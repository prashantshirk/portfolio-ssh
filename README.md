# portfolio-ssh

`ssh yourdomain.com` -> renders this Ink TUI instead of a real shell.

## 1. Install & preview locally

```bash
npm install
npm run keygen                 # generates keys/host_key (needed for the SSH server, not for local.js)
node local.js                  # preview directly in your terminal, no SSH involved
```

Use ←/→ to switch sections (Tab works everywhere, including Ask and Watch), Esc or `h` to go back to About (Esc only in Ask; Esc closes an open project first), `q` (except in Ask) or Ctrl+C to quit.

## 2. Generate your own ASCII assets

```bash
# portrait - point it at any photo
node scripts/image-to-ascii.js /path/to/your-photo.jpg 60
# writes ascii/portrait.txt - open it and eyeball it, re-run with a different width if it looks off

# name banner
node scripts/generate-name-banner.js "YourName" "Standard"
# writes ascii/banner.txt - browse fonts at figlet.org, pass the font name as 2nd arg
```

Both scripts overwrite the placeholder files in `ascii/`. Re-run `node local.js` after each to check it fits your terminal width (aim for the two columns fitting in ~100-120 char wide terminal).

## 3. Edit your content

- `src/screens/Projects.js` - your project list
- `src/screens/Reflections.js` - short blog-style notes
- `src/screens/Resume.js` - quick resume summary
- `src/screens/Contacts.js` - links
- `src/screens/Home.js` - bio text + nav items

## 4. Test the actual SSH path locally

```bash
node server.js                       # starts on 0.0.0.0:2222
# in another terminal:
ssh -p 2222 localhost
```

## 5. Deploy to your Azure VM

```bash
# on the VM
sudo useradd -r -s /usr/sbin/nologin sshportfolio
sudo mkdir -p /opt/portfolio-ssh
sudo chown sshportfolio:sshportfolio /opt/portfolio-ssh

# copy the project over (scp/rsync/git clone), then as the sshportfolio user or root:
cd /opt/portfolio-ssh
npm install --omit=dev
npm run keygen

sudo cp deploy/portfolio-ssh.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now portfolio-ssh
sudo systemctl status portfolio-ssh
```

## 6. Networking - point a domain at it without exposing your real VM IP

**Recommended: Cloudflare Spectrum (Pro plan, $20/mo)**
1. Cloudflare dashboard -> Spectrum -> Create application -> type **SSH**.
2. Domain: `ssh.yourdomain.com`. Origin: `<vm-public-ip>:2222`.
3. Lock Azure NSG inbound on port 2222 to Cloudflare's published ranges only
   (https://www.cloudflare.com/ips-v4 and -v6) - deny everything else on that port.

DNS for `ssh.yourdomain.com` now resolves to a Cloudflare edge IP, not your VM.
You also get free L4 DDoS absorption.

**Free alternative:** plain A record -> VM IP, on a nonstandard port, plus
`fail2ban` watching connection attempts. Your real IP is discoverable via DNS,
but there's nothing to exploit behind it - `exec`/`sftp` are rejected in
`server.js`, so it's a read-only display, not a shell.

## Notes

- No JSX/build step - everything uses `React.createElement` directly so
  `node server.js` runs as-is on the VM.
- `client.on('authentication', ctx => ctx.accept())` intentionally accepts
  any connection with no real auth check - this app has no shell, no file
  access, and no state, so there's nothing to protect.





  cd /opt/portfolio-ssh
git pull
sudo systemctl restart portfolio-ssh
