# Fase 1 — Preparar la VPS Hostinger KVM2

Estos pasos se ejecutan una sola vez al configurar el servidor.

## 1.1 Acceso inicial y usuarios

```bash
# Conectar como root
ssh root@<IP_VPS>

# Actualizar sistema
apt update && apt upgrade -y

# Crear usuario admin (con sudo, para mantenimiento)
adduser admin
usermod -aG sudo admin

# Crear usuario deploy (sin sudo, para despliegues)
adduser deploy

# SSH key-based auth para deploy
mkdir -p /home/deploy/.ssh
echo "ssh-ed25519 AAAA..." >> /home/deploy/.ssh/authorized_keys
chmod 700 /home/deploy/.ssh
chmod 600 /home/deploy/.ssh/authorized_keys
chown -R deploy:deploy /home/deploy/.ssh

# Repetir para admin si es necesario
```

## 1.2 Hardening SSH

Editar `/etc/ssh/sshd_config`:

```
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
AllowUsers deploy admin
```

```bash
systemctl restart sshd
```

## 1.3 Firewall (UFW)

```bash
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp    # SSH
ufw allow 80/tcp    # HTTP (Caddy redirige a HTTPS)
ufw allow 443/tcp   # HTTPS
ufw enable
ufw status
```

## 1.4 Proteccion adicional

```bash
# Fail2ban (proteccion contra fuerza bruta SSH)
apt install -y fail2ban
systemctl enable fail2ban

# Actualizaciones automaticas de seguridad
apt install -y unattended-upgrades
dpkg-reconfigure -plow unattended-upgrades
```

## 1.5 Instalar Docker

```bash
curl -fsSL https://get.docker.com | sh
usermod -aG docker deploy

# Verificar
su - deploy
docker --version
docker compose version
```

## 1.6 Estructura de directorios

```bash
su - deploy
mkdir -p ~/apps/stock-control
mkdir -p ~/backups
mkdir -p ~/uploads
mkdir -p ~/certs    # Para certificados AFIP (.crt y .key)
```

## 1.7 Configurar logrotate para Docker

Crear `/etc/docker/daemon.json`:

```json
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}
```

```bash
systemctl restart docker
```
