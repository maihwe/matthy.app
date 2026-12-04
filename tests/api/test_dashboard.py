"""The built dashboard and its group deep links use the same Django entry point."""

from pathlib import Path
from uuid import uuid4

import pytest
from django.conf import settings
from django.test import Client
from django.urls import reverse

pytestmark = pytest.mark.api


def test_built_dashboard_serves_app_and_group_links(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(settings, "BASE_DIR", tmp_path)
    index = tmp_path / "static" / "dashboard" / "index.html"
    index.parent.mkdir(parents=True)
    index.write_text('<div id="root"></div>', encoding="utf-8")
    client = Client()

    for url in (reverse("dashboard"), reverse("dashboard-group", args=[uuid4()])):
        response = client.get(url)
        assert response.status_code == 200
        assert response.content == b'<div id="root"></div>'
        assert "no-store" in response.headers["Cache-Control"]


def test_dashboard_without_build_is_unavailable(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(settings, "BASE_DIR", tmp_path)
    client = Client()
    assert client.get(reverse("dashboard")).status_code == 503
    assert client.post(reverse("dashboard")).status_code == 405
