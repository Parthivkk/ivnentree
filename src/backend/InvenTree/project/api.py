from django.urls import path
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.filters import SearchFilter, OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend

from .models import Project, ProjectUser, ProjectPart
from .serializers import (
    ProjectSerializer,
    ProjectUserSerializer,
    ProjectPartSerializer,
)
from .filters import (
    ProjectFilter,
    ProjectUserFilter,
    ProjectPartFilter,
)

class ProjectViewSet(viewsets.ModelViewSet):
    queryset = Project.objects.all()
    serializer_class = ProjectSerializer
    permission_classes = [IsAuthenticated]

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter,
    ]

    filterset_class = ProjectFilter

    search_fields = [
        'name',
        'description',
        'status',
    ]

    ordering_fields = [
        'name',
        'created',
        'updated',
        'status',
    ]

    ordering = ['name']

class ProjectUserViewSet(viewsets.ModelViewSet):
    queryset = ProjectUser.objects.all()
    serializer_class = ProjectUserSerializer
    permission_classes = [IsAuthenticated]

    filter_backends = [DjangoFilterBackend]
    filterset_class = ProjectUserFilter

class ProjectPartViewSet(viewsets.ModelViewSet):
    queryset = ProjectPart.objects.all()
    serializer_class = ProjectPartSerializer
    permission_classes = [IsAuthenticated]

    filter_backends = [DjangoFilterBackend]
    filterset_class = ProjectPartFilter

project_api_urls = [
    path('', ProjectViewSet.as_view({'get': 'list', 'post': 'create'}), name='api-project-list'),
    path('<int:pk>/', ProjectViewSet.as_view({
        'get': 'retrieve',
        'put': 'update',
        'patch': 'partial_update',
        'delete': 'destroy',
    }), name='api-project-detail'),

    path('users/', ProjectUserViewSet.as_view({'get': 'list', 'post': 'create'})),
    path('users/<int:pk>/', ProjectUserViewSet.as_view({'delete': 'destroy'})),

    path('parts/', ProjectPartViewSet.as_view({'get': 'list', 'post': 'create'})),
    path('parts/<int:pk>/', ProjectPartViewSet.as_view({'delete': 'destroy'})),
]
