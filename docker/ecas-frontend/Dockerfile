# ECAS frontend (web-app) image: built by the dev pipeline for OpenShift, and locally with
#
#   docker compose -f docker/docker-compose.frontend.yml build
#
# Build from the repository root. PHP_VERSION is the PHP minor only, so every build picks up the
# latest 8.3.x patch release; build with --pull so a cached base image is not reused.

ARG PHP_VERSION=8.3
ARG NODE_VERSION=22
ARG COMPOSER_VERSION=2.10

# --- Vue/Sass assets ---
FROM node:${NODE_VERSION}-bookworm AS assets
WORKDIR /app
COPY web-app/package.json web-app/package-lock.json ./
# npm install, not npm ci: package-lock.json is out of sync with package.json.
RUN npm install --no-audit --no-fund
# laravel-mix only writes into public/ (fonts, mix-manifest.json) when it finds ./artisan.
COPY web-app/artisan web-app/webpack.mix.js ./
COPY web-app/resources ./resources
COPY web-app/public ./public
# webpack 4 (laravel-mix 4) hashes with md4, which Node 17+ only allows through the legacy OpenSSL provider.
RUN NODE_OPTIONS=--openssl-legacy-provider npm run production

# --- Composer packages: the autoloader and scripts run later, on the target PHP ---
FROM composer:${COMPOSER_VERSION} AS vendor
# ARGs are environment variables in RUN, and Composer reads COMPOSER_NO_DEV from the environment.
# Defaults to --no-dev for production; build with COMPOSER_NO_DEV=0 for phpunit/dusk.
ARG COMPOSER_NO_DEV=1
WORKDIR /app
COPY web-app/composer.json web-app/composer.lock ./
RUN composer install --no-interaction --no-progress --no-scripts --no-autoloader

# --- Runtime: Apache + mod_php on port 8080 ---
FROM php:${PHP_VERSION}-apache-bookworm
# Read by composer dump-autoload below, same as the vendor stage.
ARG COMPOSER_NO_DEV=1
ENV COMPOSER_ALLOW_SUPERUSER=1

COPY --from=vendor /usr/bin/composer /usr/local/bin/composer

RUN a2enmod rewrite headers \
 && echo 'Listen 8080' > /etc/apache2/ports.conf \
 && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY docker/ecas-frontend/apache-vhost.conf /etc/apache2/sites-available/000-default.conf
COPY docker/ecas-frontend/upload-limits.ini $PHP_INI_DIR/conf.d/

WORKDIR /var/www/html
COPY --from=vendor /app/vendor ./vendor
COPY web-app/ ./
COPY --from=assets /app/public ./public

# dump-autoload also runs the post-autoload-dump scripts (artisan package:discover).
# OpenShift runs the container as a random UID in group 0, so everything Apache and Laravel
# write to must be group-0 writable.
RUN composer dump-autoload --optimize --no-interaction \
 && mkdir -p storage/logs storage/framework/cache/data storage/framework/sessions storage/framework/views bootstrap/cache \
 && chown -R www-data:0 storage bootstrap/cache /var/run/apache2 /var/lock/apache2 /var/log/apache2 \
 && chmod -R g=u storage bootstrap/cache /var/run/apache2 /var/lock/apache2 /var/log/apache2

# www-data, by number so OpenShift's runAsNonRoot check can verify it.
USER 33
EXPOSE 8080
