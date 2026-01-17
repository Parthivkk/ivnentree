from rest_framework import serializers
from importer.registry import register_importer
from InvenTree.mixins import DataImportExportSerializerMixin

from .models import Project, ProjectPart
from part.models import Part

class PartLookupField(serializers.PrimaryKeyRelatedField):
    """
    Allows resolving Part by:
    - PK
    - IPN
    - Name
    """

    def to_internal_value(self, data):
        # 1️⃣ If numeric → treat as PK
        if isinstance(data, int) or (isinstance(data, str) and data.isdigit()):
            try:
                return Part.objects.get(pk=int(data))
            except Part.DoesNotExist:
                raise serializers.ValidationError(f"Part with ID '{data}' not found")

        # 2️⃣ Try IPN
        try:
            return Part.objects.get(IPN=data)
        except Part.DoesNotExist:
            pass

        # 3️⃣ Try name
        try:
            return Part.objects.get(name=data)
        except Part.DoesNotExist:
            raise serializers.ValidationError(
                f"Part '{data}' not found (by ID, IPN, or name)"
            )


@register_importer()
class ProjectPartImportSerializer(
    DataImportExportSerializerMixin,
    serializers.ModelSerializer
):
    class Meta:
        model = ProjectPart
        fields = ['pk', 'project', 'part']

    project = serializers.PrimaryKeyRelatedField(
        queryset=Project.objects.all(),
        required=True
    )

    part = PartLookupField(
        queryset=Part.objects.all(),
        required=True
    ) 