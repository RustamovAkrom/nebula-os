#!/bin/sh
set -e
cd /app
LOCK_FILE=/tmp/docker-entrypoint.lock
exec 9>"$LOCK_FILE"
flock 9
python manage.py migrate --noinput
python manage.py collectstatic --noinput --clear
exec "$@"
