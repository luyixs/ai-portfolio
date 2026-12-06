#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""一键把本目录发布到 GitHub Pages：建仓库 -> 推送 -> 开启 Pages -> 等构建 -> 打印地址。

用法：
    python deploy.py --token ghp_xxx                  # 默认仓库名 ai-portfolio
    python deploy.py --token ghp_xxx --repo luyixs.github.io
    set GITHUB_TOKEN=ghp_xxx && python deploy.py      # 也可以用环境变量

令牌权限：repo（公开仓库至少需要 public_repo）+ workflow。
令牌只用于本次 HTTP 请求和 git push，不写入任何文件。
"""
import argparse
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

API = "https://api.github.com"
UA = "luyixs-portfolio-deploy"
HERE = os.path.dirname(os.path.abspath(__file__))


def api(method, path, token, body=None):
    url = path if path.startswith("http") else API + path
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    r.add_header("Authorization", "Bearer " + token)
    r.add_header("Accept", "application/vnd.github+json")
    r.add_header("X-GitHub-Api-Version", "2022-11-28")
    r.add_header("User-Agent", UA)
    if data:
        r.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(r, timeout=45) as resp:
            raw = resp.read()
            return resp.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            payload = json.loads(raw)
        except Exception:
            payload = {"message": raw.decode("utf-8", "replace")[:400]}
        return e.code, payload


def need(status, payload, ok=(200, 201, 204), what=""):
    if status in ok:
        return payload
    msg = payload.get("message") if isinstance(payload, dict) else str(payload)
    errors = payload.get("errors") if isinstance(payload, dict) else None
    print("  [x] %s 失败：HTTP %s %s %s" % (what, status, msg, errors or ""))
    return None


def git(*args, **kw):
    cmd = ["git"] + list(args)
    p = subprocess.run(cmd, cwd=HERE, capture_output=True, text=True,
                       encoding="utf-8", errors="replace", **kw)
    return p.returncode, (p.stdout or "") + (p.stderr or "")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--token", default=os.environ.get("GITHUB_TOKEN", ""))
    ap.add_argument("--repo", default="ai-portfolio")
    ap.add_argument("--private", action="store_true")
    ap.add_argument("--wait", type=int, default=300, help="等待构建的秒数")
    args = ap.parse_args()

    token = args.token.strip()
    if not token:
        print("缺少令牌。用法：python deploy.py --token ghp_xxx")
        return 2

    print("[1/6] 校验令牌与账号 ...")
    status, me = api("GET", "/user", token)
    if not need(status, me, what="读取账号"):
        print("      密码不可用于 GitHub API，必须用 Personal Access Token。")
        return 2
    login = me["login"]
    print("      已认证：%s（%s）" % (login, me.get("name") or "无昵称"))

    repo = args.repo or "ai-portfolio"
    full = "%s/%s" % (login, repo)

    print("[2/6] 准备仓库 %s ..." % full)
    status, info = api("GET", "/repos/" + full, token)
    if status == 200:
        print("      仓库已存在，直接使用")
    elif status == 404:
        payload = {"name": repo, "private": bool(args.private), "has_issues": False,
                   "has_wiki": False, "auto_init": False,
                   "description": "个人项目作品集 · AI 应用开发"}
        status, info = api("POST", "/user/repos", token, payload)
        if not need(status, info, what="创建仓库"):
            return 2
        print("      已创建：%s" % info["html_url"])
    else:
        need(status, info, what="查询仓库")
        return 2

    print("[3/6] 推送 main 分支 ...")
    rc, out = git("rev-parse", "--is-inside-work-tree")
    if rc != 0:
        print("  [x] 当前目录不是 git 仓库")
        return 2
    git("remote", "remove", "origin")
    git("remote", "add", "origin", "https://github.com/%s.git" % full)
    auth_url = "https://x-access-token:%s@github.com/%s.git" % (token, full)
    rc, out = git("-c", "credential.helper=", "push", "--force", auth_url, "main:main")
    if rc != 0:
        print("  [x] 推送失败：\n" + out[-1500:])
        return 2
    print("      推送完成")

    print("[4/6] 开启 GitHub Pages（Actions 构建）...")
    status, info = api("GET", "/repos/%s/pages" % full, token)
    if status == 200:
        api("PUT", "/repos/%s/pages" % full, token, {"build_type": "workflow"})
    else:
        status, info = api("POST", "/repos/%s/pages" % full, token, {"build_type": "workflow"})
        if status not in (201, 204):
            print("      Actions 模式开启失败（HTTP %s），改用分支发布" % status)
            api("POST", "/repos/%s/pages" % full, token,
                {"source": {"branch": "main", "path": "/"}})
    print("      已开启")

    print("[5/6] 触发构建 ...")
    api("POST", "/repos/%s/actions/workflows/deploy.yml/dispatches" % full, token,
        {"ref": "main"})

    print("[6/6] 等待发布 ...")
    site = "https://%s.github.io%s" % (login, "" if repo.lower().endswith(".github.io") else "/" + repo)
    deadline = time.time() + args.wait
    ok = False
    while time.time() < deadline:
        status, pg = api("GET", "/repos/%s/pages" % full, token)
        if status == 200 and pg.get("status") == "built":
            ok = True
            site = pg.get("html_url") or site
            break
        time.sleep(8)
        sys.stdout.write("      .")
        sys.stdout.flush()

    print()
    if ok:
        print("完成：%s" % site)
        print("仓库：https://github.com/%s" % full)
    else:
        print("构建还在跑或未完成，稍后看：")
        print("  仓库 Actions：https://github.com/%s/actions" % full)
        print("  页面地址（构建完成后生效）：%s" % site)
    return 0


if __name__ == "__main__":
    sys.exit(main())
