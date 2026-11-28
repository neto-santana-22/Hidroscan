from django.contrib.auth import login, logout
from django.db import transaction
from django.db.models.deletion import ProtectedError
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.exceptions import NotFound
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import User
from .permissions import IsAdministratorRole
from .serializers import (
    EmailVerificationSerializer,
    LoginSerializer,
    ResendVerificationSerializer,
    UserCreateSerializer,
    UserSerializer,
)
from .services import AccountValidationError, authenticate_user, create_user, resend_verification_code, verify_email
from .throttles import VerificationRateThrottle
from hidroscan.services import register_audit


def csrf_required(view):
    protected_view = csrf_protect(view)
    protected_view.__dict__.pop("csrf_exempt", None)
    return protected_view


@extend_schema(responses={204: None})
@api_view(["GET"])
@permission_classes([AllowAny])
@ensure_csrf_cookie
def csrf(request):
    return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(request=LoginSerializer, responses={200: UserSerializer})
@csrf_required
@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    try:
        user = authenticate_user(request=request, **serializer.validated_data)
    except AccountValidationError as error:
        return Response({"detail": str(error)}, status=status.HTTP_400_BAD_REQUEST)
    login(request, user)
    register_audit(actor=user, action="auth.login", resource=user)
    return Response(UserSerializer(user).data)


@extend_schema(request=None, responses={204: None})
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_view(request):
    user = request.user
    register_audit(actor=user, action="auth.logout", resource=user)
    logout(request)
    return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(responses=UserSerializer)
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    return Response(UserSerializer(request.user).data)


@extend_schema(request=EmailVerificationSerializer, responses=UserSerializer)
@csrf_required
@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([VerificationRateThrottle])
def email_verification(request):
    serializer = EmailVerificationSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    try:
        user = User.objects.get(email__iexact=serializer.validated_data["email"])
        if user.role != User.Role.TECNICO:
            raise AccountValidationError("Código de verificação inválido ou expirado.")
        verify_email(user=user, code=serializer.validated_data["code"])
    except (User.DoesNotExist, User.MultipleObjectsReturned):
        return Response({"detail": "Código de verificação inválido ou expirado."}, status=status.HTTP_400_BAD_REQUEST)
    except AccountValidationError:
        return Response({"detail": "Código de verificação inválido ou expirado."}, status=status.HTTP_400_BAD_REQUEST)
    register_audit(actor=user, action="user.email_verified", resource=user)
    return Response(UserSerializer(user).data)


@extend_schema(request=ResendVerificationSerializer, responses={204: None})
@api_view(["POST"])
@permission_classes([IsAdministratorRole])
def resend_verification(request):
    serializer = ResendVerificationSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    try:
        user = User.objects.get(email__iexact=serializer.validated_data["email"])
    except User.DoesNotExist:
        return Response({"detail": "Usuário não encontrado."}, status=status.HTTP_404_NOT_FOUND)
    except User.MultipleObjectsReturned:
        return Response({"detail": "Erro interno ao localizar o usuário."}, status=status.HTTP_400_BAD_REQUEST)
    if user.role != User.Role.TECNICO:
        return Response({"detail": "Reenvio permitido apenas para técnicos."}, status=status.HTTP_400_BAD_REQUEST)
    if user.email_verificado:
        return Response({"detail": "E-mail já verificado."}, status=status.HTTP_400_BAD_REQUEST)
    try:
        resend_verification_code(user=user)
    except AccountValidationError as error:
        return Response({"detail": str(error)}, status=status.HTTP_429_TOO_MANY_REQUESTS)
    register_audit(actor=request.user, action="user.verification_resent", resource=user)
    return Response(status=status.HTTP_204_NO_CONTENT)


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.order_by("email")
    permission_classes = [IsAdministratorRole]

    def get_serializer_class(self):
        return UserCreateSerializer if self.action == "create" else UserSerializer

    def perform_create(self, serializer):
        user = create_user(**serializer.validated_data)
        register_audit(actor=self.request.user, action="user.created", resource=user)
        serializer.instance = user

    def perform_update(self, serializer):
        user = serializer.save()
        register_audit(actor=self.request.user, action="user.updated", resource=user)

    @extend_schema(
        responses={
            204: None,
            409: inline_serializer(name="UserDeletionConflict", fields={"detail": serializers.CharField()}),
        }
    )
    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "Não é possível excluir este usuário porque há registros vinculados a ele."},
                status=status.HTTP_409_CONFLICT,
            )

    @transaction.atomic
    def perform_destroy(self, instance):
        register_audit(actor=self.request.user, action="user.deleted", resource=instance)
        deleted_count, _ = instance.delete()
        if not deleted_count:
            raise NotFound("Usuário não encontrado.")
