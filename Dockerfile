FROM python:3.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app
COPY requirements.txt ./
RUN python -m pip install --no-cache-dir --retries 6 --timeout 30 -r requirements.txt
COPY radar/ radar/
COPY sources.toml .
USER 1000:1000
EXPOSE 8080
HEALTHCHECK --interval=60s --timeout=6s --start-period=10s --retries=3 CMD ["python","-m","radar","check"]
CMD ["python","-m","radar","serve","--bind","0.0.0.0","--port","8080"]
