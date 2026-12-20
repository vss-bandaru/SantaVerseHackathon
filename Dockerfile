FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt && useradd --create-home santa && mkdir /data && chown santa:santa /data
COPY backend /app/backend
COPY frontend /app/frontend
USER santa
ENV DATA_DIR=/data PYTHONUNBUFFERED=1
EXPOSE 8000
CMD ["python","-m","uvicorn","--app-dir","backend","app.main:app","--host","0.0.0.0","--port","8000"]
