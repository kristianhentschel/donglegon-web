#!/bin/sh
npm run build || exit 1
(cd dist && rsync -rthi . 5yk.de:/var/www/stuff.5yk.de/donglegon-web/)
