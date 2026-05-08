import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const projectRoot = path.resolve(process.cwd())
const input = path.resolve(projectRoot, 'src', 'assets', 'images', 'app_icon.png')

const ensureDir = async (p) => {
  await fs.mkdir(p, { recursive: true })
}

const renderPng = async ({ size, outPath }) => {
  await ensureDir(path.dirname(outPath))

  const img = sharp(input)
  const meta = await img.metadata()
  const side = Math.max(meta.width || size, meta.height || size)
  const pipeline = sharp(input)
    .resize({
      width: size,
      height: size,
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })

  await pipeline.png({ compressionLevel: 9 }).toFile(outPath)
}

const androidTargets = [
  { dir: 'mipmap-mdpi', size: 48 },
  { dir: 'mipmap-hdpi', size: 72 },
  { dir: 'mipmap-xhdpi', size: 96 },
  { dir: 'mipmap-xxhdpi', size: 144 },
  { dir: 'mipmap-xxxhdpi', size: 192 },
]

const iosTargets = [
  { size: 40, filename: 'icon_20@2x.png', idiom: 'iphone', scale: '2x', logicalSize: '20x20' },
  { size: 60, filename: 'icon_20@3x.png', idiom: 'iphone', scale: '3x', logicalSize: '20x20' },
  { size: 58, filename: 'icon_29@2x.png', idiom: 'iphone', scale: '2x', logicalSize: '29x29' },
  { size: 87, filename: 'icon_29@3x.png', idiom: 'iphone', scale: '3x', logicalSize: '29x29' },
  { size: 80, filename: 'icon_40@2x.png', idiom: 'iphone', scale: '2x', logicalSize: '40x40' },
  { size: 120, filename: 'icon_40@3x.png', idiom: 'iphone', scale: '3x', logicalSize: '40x40' },
  { size: 120, filename: 'icon_60@2x.png', idiom: 'iphone', scale: '2x', logicalSize: '60x60' },
  { size: 180, filename: 'icon_60@3x.png', idiom: 'iphone', scale: '3x', logicalSize: '60x60' },
  { size: 1024, filename: 'icon_1024.png', idiom: 'ios-marketing', scale: '1x', logicalSize: '1024x1024' },
]

const main = async () => {
  try {
    await fs.access(input)
  } catch {
    console.error(`Input not found: ${input}`)
    process.exit(1)
  }

  const androidRes = path.resolve(projectRoot, 'android', 'app', 'src', 'main', 'res')
  await Promise.all(
    androidTargets.flatMap((t) => {
      const dir = path.join(androidRes, t.dir)
      return [
        renderPng({ size: t.size, outPath: path.join(dir, 'ic_launcher.png') }),
        renderPng({ size: t.size, outPath: path.join(dir, 'ic_launcher_round.png') }),
      ]
    }),
  )

  const iosSet = path.resolve(projectRoot, 'ios', 'MyBlogAndroid', 'Images.xcassets', 'AppIcon.appiconset')
  await Promise.all(iosTargets.map((t) => renderPng({ size: t.size, outPath: path.join(iosSet, t.filename) })))

  const contents = {
    images: iosTargets.map((t) => ({
      filename: t.filename,
      idiom: t.idiom,
      scale: t.scale,
      size: t.logicalSize,
    })),
    info: { author: 'xcode', version: 1 },
  }
  await fs.writeFile(path.join(iosSet, 'Contents.json'), JSON.stringify(contents, null, 2) + '\n', 'utf8')

  console.log('App icons generated successfully.')
}

main()

