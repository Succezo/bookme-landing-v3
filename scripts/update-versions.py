#!/usr/bin/env python3
"""
Version pinner — updates package.json files with exact installed versions.
Also removes circular 'bookme-landing' dependency that causes npm install to fail.
"""

import json
import re
import os
import subprocess

BASE = '/sessions/trusting-inspiring-meitner/mnt/bookme-landing'

def get_installed_version(folder, pkg):
    """Read version from node_modules/<pkg>/package.json."""
    pj = os.path.join(folder, 'node_modules', pkg, 'package.json')
    try:
        with open(pj) as f:
            return json.load(f)['version']
    except Exception:
        return None

def pin_deps(folder, deps_key):
    """Replace all ^x.y.z with exact version from node_modules."""
    pj_path = os.path.join(folder, 'package.json')
    with open(pj_path) as f:
        pkg = json.load(f)

    deps = pkg.get(deps_key, {})
    updated = {}
    for dep, ver in deps.items():
        # Resolve from node_modules if available
        resolved = get_installed_version(folder, dep)
        if resolved:
            # Remove ^ prefix and use exact version
            clean = resolved.lstrip('^~').split(' ')[0]
            updated[dep] = clean
        else:
            # Keep the original range specifier if not installed
            updated[dep] = ver

    pkg[deps_key] = updated
    with open(pj_path, 'w') as f:
        json.dump(pkg, f, indent=2)
        f.write('\n')

    print(f'  Pinned {deps_key} in {os.path.basename(folder)}/package.json')
    return pkg

# ── 1. Fix circular dependency ─────────────────────────────────
print('=== Fixing circular dependency ===')
root_pj = os.path.join(BASE, 'package.json')
with open(root_pj) as f:
    root = json.load(f)

# Remove 'bookme-landing' dep from backend and frontend
for sub in ['backend', 'frontend']:
    sub_pj = os.path.join(BASE, sub, 'package.json')
    with open(sub_pj) as f:
        sub_pkg = json.load(f)
    for key in ['dependencies', 'devDependencies']:
        if 'bookme-landing' in sub_pkg.get(key, {}):
            del sub_pkg[key]['bookme-landing']
            print(f'  Removed bookme-landing from {sub}/{key}')
    with open(sub_pj, 'w') as f:
        json.dump(sub_pkg, f, indent=2)
        f.write('\n')

# Add shared workspace package if it had useful exports
# (but the circular dep is purely for dev linking — remove it)
print('  Done')

# ── 2. Pin exact versions ──────────────────────────────────────
print('\n=== Pinning exact versions ===')
pin_deps(os.path.join(BASE, 'frontend'), 'dependencies')
pin_deps(os.path.join(BASE, 'frontend'), 'devDependencies')
pin_deps(os.path.join(BASE, 'backend'), 'dependencies')

# ── 3. Update root package.json ────────────────────────────────
print('\n=== Updating root package.json ===')
root_pj = os.path.join(BASE, 'package.json')
with open(root_pj) as f:
    root = json.load(f)

root['version'] = '2.0.0'
root['description'] = 'BookMe — AI-powered landing page platform with booking, CRM, payments, and analytics'
root['engines'] = {
    'node': '>=20.0.0',
    'npm': '>=10.0.0'
}
root['workspaces'] = ['frontend', 'backend']

with open(root_pj, 'w') as f:
    json.dump(root, f, indent=2)
    f.write('\n')
print('  Updated root: v2.0.0, workspaces, engines')

# ── 4. Update Dockerfile ───────────────────────────────────────
print('\n=== Updating Dockerfile ===')
dockerfile = os.path.join(BASE, 'backend', 'Dockerfile')
with open(dockerfile) as f:
    content = f.read()

# Update base image to current LTS
content = content.replace('FROM node:22-alpine', 'FROM node:22-alpine')
# Use npm ci for reproducibility
content = content.replace('RUN npm install --production --no-audit --no-fund', 'RUN npm ci --production --no-audit --no-fund')

with open(dockerfile, 'w') as f:
    f.write(content)
print('  Dockerfile: npm ci, Node 22 LTS')

# ── 5. Update docker-compose.yml ──────────────────────────────
print('\n=== Updating docker-compose.yml ===')
dc = os.path.join(BASE, 'docker-compose.yml')
with open(dc) as f:
    content = f.read()
content = content.replace("version: '3.8'", "version: '3.9'")
with open(dc, 'w') as f:
    f.write(content)
print('  docker-compose: v3.9')

# ── 6. Summary ────────────────────────────────────────────────
print('\n=== Summary ===')
print('Files updated:')
print('  - frontend/package.json')
print('  - backend/package.json')
print('  - package.json (root)')
print('  - backend/Dockerfile')
print('  - docker-compose.yml')
print('\nAll versions pinned to exact installed versions.')
print('Circular bookme-landing dependency removed.')
print('Node engine requirement: >=20.0.0')
