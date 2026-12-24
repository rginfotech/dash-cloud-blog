# Rebuilding the blog admin server

The admin (Decap CMS) and the publisher run on one Linux server. Everything they need
is in this repo except three things kept only on the server: the admin password, the
GitHub deploy key, and any drafts not yet published.

Flow: editor saves in `/blog/admin/` → `dashcloud-decap` writes the Markdown into
`/opt/dashcloud-blog/repo` → `dashcloud-publisher` (`scripts/publisher.mjs`) notices the
change, builds, swaps `/opt/dashcloud-blog/current`, commits and pushes to GitHub →
Cloudflare builds and deploys the live blog at dashcloud.in/blog.

## Steps (as root, RHEL/Rocky/Alma with nginx; adapt for Ubuntu)

1. User and folders
   ```bash
   useradd -r -m -d /opt/dashcloud-blog -s /bin/bash dcblog
   mkdir -p /opt/dashcloud-blog/{builds,logs}
   ```
2. Node 22 into `/opt/dashcloud-blog/node` (official tarball from nodejs.org, extracted there).
3. GitHub access for pushes: create an SSH key for `dcblog`
   (`runuser -u dcblog -- ssh-keygen -t ed25519 -N "" -f /opt/dashcloud-blog/.ssh/id_ed25519`)
   and add the public key as a **deploy key with write access** on `rginfotech/dash-cloud-blog`.
4. Clone and install
   ```bash
   runuser -u dcblog -- env HOME=/opt/dashcloud-blog git clone git@github.com:rginfotech/dash-cloud-blog.git /opt/dashcloud-blog/repo
   cd /opt/dashcloud-blog/repo && runuser -u dcblog -- env HOME=/opt/dashcloud-blog PATH=/opt/dashcloud-blog/node/bin:$PATH npm ci
   runuser -u dcblog -- env HOME=/opt/dashcloud-blog git config user.name "DashCloud Admin"
   runuser -u dcblog -- env HOME=/opt/dashcloud-blog git config user.email blog-admin@dashcloud.in
   ```
5. Admin password (basic auth, user `seo`)
   ```bash
   PW=$(openssl rand -base64 18 | tr -d "/+=" | cut -c1-20)
   printf "seo:%s\n" "$(openssl passwd -apr1 "$PW")" > /etc/nginx/dashcloud-blog.htpasswd
   chmod 640 /etc/nginx/dashcloud-blog.htpasswd; chgrp nginx /etc/nginx/dashcloud-blog.htpasswd
   echo "$PW"   # give this to the team; it is not stored anywhere else
   ```
6. Services and nginx
   ```bash
   cp deploy/dashcloud-decap.service deploy/dashcloud-publisher.service /etc/systemd/system/
   cp deploy/dashcloud-blog.nginx.conf /etc/nginx/conf.d/dashcloud-blog.conf
   systemctl daemon-reload && systemctl enable --now dashcloud-decap dashcloud-publisher
   ```
7. SELinux (RHEL family only)
   ```bash
   semanage port -a -t http_port_t -p tcp 8095
   semanage port -a -t http_port_t -p tcp 8081
   semanage fcontext -a -t httpd_sys_content_t "/opt/dashcloud-blog(/.*)?"
   restorecon -R /opt/dashcloud-blog
   ```
8. `nginx -t && systemctl reload nginx`, and open TCP 8095 in the server/cloud firewall.
9. The publisher makes the first build into `/opt/dashcloud-blog/current` within a few
   seconds. Then open `http://<server-ip>:8095/blog/admin/`.

If the server IP changes, nothing in the repo needs editing: the admin uses relative URLs.
