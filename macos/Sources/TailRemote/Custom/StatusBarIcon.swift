import AppKit

/// APP-005: 메뉴 막대에 표시하는 터널 모양. 템플릿 이미지라 밝고 어두운 메뉴 막대에 맞춰 색이 바뀐다.
enum StatusBarIcon {
    private static let size = NSSize(width: 18, height: 18)

    static func make() -> NSImage {
        let image = NSImage(size: size, flipped: false) { _ in
            NSColor.black.set()
            let outer = arch(width: 13.5, height: 13.5)
            outer.lineWidth = 2
            outer.lineCapStyle = .round
            outer.stroke()
            arch(width: 6, height: 8.5).fill()
            return true
        }
        image.isTemplate = true
        return image
    }

    /// 가운데 아래에 놓인 아치. 바닥은 열려 있고 채우면 닫힌다.
    private static func arch(width: CGFloat, height: CGFloat) -> NSBezierPath {
        let bottom: CGFloat = 2
        let radius = width / 2
        let center = NSPoint(x: size.width / 2, y: bottom + height - radius)
        let path = NSBezierPath()
        path.move(to: NSPoint(x: center.x - radius, y: bottom))
        path.line(to: NSPoint(x: center.x - radius, y: center.y))
        path.appendArc(withCenter: center, radius: radius, startAngle: 180, endAngle: 0, clockwise: true)
        path.line(to: NSPoint(x: center.x + radius, y: bottom))
        return path
    }
}
