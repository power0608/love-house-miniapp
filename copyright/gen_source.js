/* 软著申请材料生成器：源程序文档（前30页+后30页，每页50行，共60页） */
const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const OUT = path.join(__dirname, '源程序-恋爱小屋小程序软件V1.0.html')

// 源码拼接顺序（逻辑顺序：入口→类型→工具→服务→页面→组件）
const FILES = [
  'src/app.config.ts',
  'src/app.tsx',
  'src/types/index.ts',
  'src/utils/constants.ts',
  'src/utils/date.ts',
  'src/services/api.ts',
  'src/services/cloudbase.ts',
  'src/store/user.tsx',
  'src/pages/home/index.tsx',
  'src/pages/whisper/index.tsx',
  'src/pages/mine/index.tsx',
  'src/pages/plan/index.tsx',
  'src/pages/plan-edit/index.tsx',
  'src/pages/bind/index.tsx',
  'src/services/avatar.ts',
  'src/services/sticker.ts',
  'src/components/AvatarCropper/index.tsx',
  'src/components/AvatarPair/index.tsx',
  'src/components/PlanTable/index.tsx',
  'src/components/BindGuide/index.tsx',
  'src/components/EmptyState/index.tsx'
]

// 敏感信息替换
function sanitize(line) {
  // JWT（publishable key 等）整串隐去
  return line.replace(/eyJ[A-Za-z0-9_\-\.]{80,}/g, '[已隐去-公开密钥]')
}

let allLines = []
for (const rel of FILES) {
  const full = path.join(ROOT, rel)
  if (!fs.existsSync(full)) {
    console.log('SKIP(不存在):', rel)
    continue
  }
  allLines.push('// ==================== ' + rel + ' ====================')
  const content = fs.readFileSync(full, 'utf-8')
  for (const raw of content.split(/\r?\n/)) {
    allLines.push(sanitize(raw))
  }
}

console.log('总行数:', allLines.length)

const PER_PAGE = 50
const FRONT_PAGES = 30
const BACK_PAGES = 30

// 前 30 页 + 后 30 页
let selected = allLines.slice(0, FRONT_PAGES * PER_PAGE)
if (allLines.length > (FRONT_PAGES + BACK_PAGES) * PER_PAGE) {
  selected = selected.concat(allLines.slice(-BACK_PAGES * PER_PAGE))
}

const totalPages = Math.ceil(selected.length / PER_PAGE)
console.log('选取行数:', selected.length, '→ 总页数:', totalPages)

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

let pagesHtml = ''
for (let p = 0; p < totalPages; p++) {
  const lines = selected.slice(p * PER_PAGE, (p + 1) * PER_PAGE)
  pagesHtml += '<div class="page">\n'
  pagesHtml += '<div class="header">恋爱小屋小程序软件 V1.0&nbsp;&nbsp;&nbsp;源程序&nbsp;&nbsp;&nbsp;第 ' + (p + 1) + ' 页 / 共 ' + totalPages + ' 页</div>\n'
  pagesHtml += '<pre>' + lines.map(esc).join('\n') + '</pre>\n'
  pagesHtml += '</div>\n'
}

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>恋爱小屋小程序软件 V1.0 源程序</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  body { margin: 0; font-family: "Cascadia Mono", Consolas, "Courier New", monospace; }
  .page { page-break-after: always; }
  .page:last-child { page-break-after: auto; }
  .header {
    font-family: SimSun, serif; font-size: 10.5pt; color: #333;
    border-bottom: 1px solid #999; padding-bottom: 4px; margin-bottom: 8px;
    text-align: center;
  }
  pre {
    margin: 0; white-space: pre-wrap; word-break: break-all;
    font-size: 8pt; line-height: 1.28; color: #000;
  }
  @media print { .tip { display: none; } }
  .tip {
    font-family: "Microsoft YaHei", sans-serif; background: #fff8e1;
    border: 1px solid #f0c040; padding: 12px 16px; margin: 16px;
    font-size: 14px; border-radius: 6px;
  }
</style>
</head>
<body>
<div class="tip">
  导出 PDF 方法：本页面按 A4 排版（每页 50 行）。按 Ctrl+P 打开打印 → 打印机选「另存为 PDF」→ 纸张 A4、边距「默认」→ 保存。<br>
  上传版权中心时请使用导出的 PDF，本提示页不会出现在 PDF 中。
</div>
${pagesHtml}
</body>
</html>`

fs.writeFileSync(OUT, html, 'utf-8')
console.log('已生成:', OUT)
