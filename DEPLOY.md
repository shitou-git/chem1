# 部署到 GitHub Pages

## 仓库

- 地址：https://github.com/shitou-git/chem1
- 可见性：公开（Public，免费 Pages 可用）
- 默认分支：`main`

## 一、本机推送（已登录 GitHub 的电脑）

```bash
# 解压源码包（包内根目录即为工程文件）
tar xzf chem1-src.tar.gz -d chem1
cd chem1

git init
git add .
git commit -m "chem-lab v1.15.8"

git remote add origin https://github.com/shitou-git/chem1.git
git push -u origin main
```

> 远端已存在一个由连接器生成的初始提交。若 `git push` 提示
> `unrelated histories`，改用强制推送覆盖即可：
>
> ```bash
> git push -u origin main --force
> ```

## 二、Pages 自动部署（无需手动开启）

工程已内置 GitHub Actions：`.github/workflows/ci.yml`。

- 推送 `main` 后，Actions 依次执行：`npm ci → check → lint → test → build`
- 构建通过后自动 `configure-pages → upload-pages-artifact(dist) → deploy-pages`
- 因此**不需要**到仓库 Settings 里手动开启 Pages；Actions 跑绿后站点自动上线

部署完成后的访问地址：

```
https://shitou-git.github.io/chem1/
```

> 构建配置已适配子路径：`vite.config.ts` 中 `base: './'`，路由使用 `HashRouter`，
> 在 Pages 子路径下资源加载与刷新均不会 404。

## 三、本地验证

```bash
npm install
npm run check    # 类型检查
npm run test     # 单元测试（70 项）
npm run build    # 生产构建，产物在 dist/
```

## 四、若由助手在云端直推

需要提供一个具备 `repo` 写权限的 GitHub Personal Access Token（classic，勾选 `repo`）；
或在浏览器接管登录 GitHub。凭据仅用于本次推送，不写入仓库。
