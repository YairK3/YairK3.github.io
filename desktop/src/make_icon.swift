// Draws the app icon (1024x1024 PNG) in the game's colours:
// a gold targeting reticle locked on an orange bug, on a dark rounded tile.
// Usage: swift make_icon.swift out.png

import Cocoa

let out = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "icon_1024.png"
let S: CGFloat = 1024
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(S), pixelsHigh: Int(S),
                           bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                           colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.saveGraphicsState()
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
let ctx = NSGraphicsContext.current!.cgContext

func rgb(_ h: UInt32, _ a: CGFloat = 1) -> CGColor {
    CGColor(red: CGFloat((h >> 16) & 255) / 255, green: CGFloat((h >> 8) & 255) / 255,
            blue: CGFloat(h & 255) / 255, alpha: a)
}
let gold = rgb(0xffd23c), dark = rgb(0x14171c)

// Tile: macOS icon grid (824 px body, 100 px margin), with a soft shadow.
let tile = CGRect(x: 100, y: 100, width: 824, height: 824)
let tilePath = CGPath(roundedRect: tile, cornerWidth: 185, cornerHeight: 185, transform: nil)
ctx.saveGState()
ctx.setShadow(offset: CGSize(width: 0, height: -12), blur: 28, color: rgb(0x000000, 0.45))
ctx.addPath(tilePath); ctx.setFillColor(dark); ctx.fillPath()
ctx.restoreGState()

// Background: purple hive glow over grey ground, clipped to the tile.
ctx.saveGState()
ctx.addPath(tilePath); ctx.clip()
let bg = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(),
                    colors: [rgb(0x3a3f48), rgb(0x1b1e24)] as CFArray, locations: [0, 1])!
ctx.drawLinearGradient(bg, start: CGPoint(x: 512, y: 924), end: CGPoint(x: 512, y: 100), options: [])
let glow = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(),
                      colors: [rgb(0x7b2fbf, 0.75), rgb(0x7b2fbf, 0)] as CFArray, locations: [0, 1])!
ctx.drawRadialGradient(glow, startCenter: CGPoint(x: 512, y: 500), startRadius: 0,
                       endCenter: CGPoint(x: 512, y: 500), endRadius: 380, options: [])
// a couple of craters
for (x, y, r) in [(250.0, 760.0, 70.0), (800.0, 250.0, 55.0)] {
    ctx.setFillColor(rgb(0x111318, 0.8)); ctx.fillEllipse(in: CGRect(x: x - r, y: y - r, width: 2 * r, height: 2 * r))
    ctx.setStrokeColor(rgb(0x6a707a, 0.8)); ctx.setLineWidth(8)
    ctx.strokeEllipse(in: CGRect(x: x - r, y: y - r, width: 2 * r, height: 2 * r))
}
ctx.restoreGState()

// The bug, seen from above, head up.
ctx.saveGState()
ctx.translateBy(x: 512, y: 500)
ctx.setLineCap(.round)
ctx.setStrokeColor(rgb(0x3b1f0e)); ctx.setLineWidth(18)
for side in [-1.0, 1.0] {
    for (y0, dx, dy) in [(40.0, 150.0, 70.0), (0.0, 165.0, 0.0), (-40.0, 150.0, -80.0)] {
        ctx.move(to: CGPoint(x: side * 40, y: y0))
        ctx.addLine(to: CGPoint(x: side * (dx - 40), y: y0 + dy * 0.4))
        ctx.addLine(to: CGPoint(x: side * dx, y: y0 + dy))
    }
}
ctx.strokePath()
// mandibles
ctx.setLineWidth(16)
for side in [-1.0, 1.0] {
    ctx.move(to: CGPoint(x: side * 22, y: 150))
    ctx.addQuadCurve(to: CGPoint(x: side * 8, y: 215), control: CGPoint(x: side * 55, y: 195))
}
ctx.strokePath()
func blob(_ r: CGRect, _ fill: UInt32) {
    ctx.setFillColor(rgb(fill)); ctx.fillEllipse(in: r)
    ctx.setStrokeColor(rgb(0x3b1f0e)); ctx.setLineWidth(10); ctx.strokeEllipse(in: r)
}
blob(CGRect(x: -78, y: -190, width: 156, height: 200), 0xd8742a)   // abdomen
blob(CGRect(x: -52, y: -10, width: 104, height: 110), 0xe8893a)    // thorax
blob(CGRect(x: -42, y: 85, width: 84, height: 80), 0xf09a48)       // head
// abdomen stripes
ctx.setStrokeColor(rgb(0x8a3f14)); ctx.setLineWidth(10)
for y in [-140.0, -95.0, -50.0] {
    ctx.move(to: CGPoint(x: -62, y: y)); ctx.addQuadCurve(to: CGPoint(x: 62, y: y), control: CGPoint(x: 0, y: y + 22))
}
ctx.strokePath()
// glowing eyes
ctx.setFillColor(rgb(0xfff2a8))
ctx.fillEllipse(in: CGRect(x: -30, y: 128, width: 20, height: 20))
ctx.fillEllipse(in: CGRect(x: 10, y: 128, width: 20, height: 20))
ctx.restoreGState()

// Reticle: gold ring with four ticks, a red laser dot in the middle.
ctx.saveGState()
let c = CGPoint(x: 512, y: 512)
ctx.setShadow(offset: .zero, blur: 18, color: rgb(0xffd23c, 0.7))
ctx.setStrokeColor(gold); ctx.setLineWidth(34)
ctx.strokeEllipse(in: CGRect(x: c.x - 300, y: c.y - 300, width: 600, height: 600))
ctx.setLineCap(.round); ctx.setLineWidth(30)
for (dx, dy) in [(0.0, 1.0), (0.0, -1.0), (1.0, 0.0), (-1.0, 0.0)] {
    ctx.move(to: CGPoint(x: c.x + dx * 240, y: c.y + dy * 240))
    ctx.addLine(to: CGPoint(x: c.x + dx * 370, y: c.y + dy * 370))
}
ctx.strokePath()
ctx.restoreGState()
ctx.setFillColor(rgb(0xff3b30))
ctx.setShadow(offset: .zero, blur: 20, color: rgb(0xff3b30, 0.9))
ctx.fillEllipse(in: CGRect(x: c.x - 20, y: c.y - 20, width: 40, height: 40))

NSGraphicsContext.restoreGraphicsState()
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: out))
print("wrote \(out)")
