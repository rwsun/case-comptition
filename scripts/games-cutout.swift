// Cuts the main subject out of each photo and puts it on plain white, using macOS's built-in Vision (macOS 14+).
// Everything runs on this Mac; nothing is uploaded.
// Usage: swiftc -O scripts/games-cutout.swift -o /tmp/cutout && /tmp/cutout <out folder> <photo>...
import AppKit
import CoreImage
import Vision

let args = CommandLine.arguments
guard args.count > 2 else { print("Usage: cutout <out folder> <photo>..."); exit(1) }
let out = URL(fileURLWithPath: args[1])
let context = CIContext()

for path in args.dropFirst(2) {
  autoreleasepool {
    let url = URL(fileURLWithPath: path)
    // Keep the subgenre folder: pizza/garlic.jpg -> <out>/pizza/garlic.png
    let folder = out.appendingPathComponent(url.deletingLastPathComponent().lastPathComponent)
    let name = url.deletingPathExtension().lastPathComponent
    do {
      let handler = VNImageRequestHandler(url: url)
      let request = VNGenerateForegroundInstanceMaskRequest()
      try handler.perform([request])
      guard let found = request.results?.first else { print("no subject: \(folder.lastPathComponent)/\(name)"); return }
      let buffer = try found.generateMaskedImage(ofInstances: found.allInstances, from: handler, croppedToInstancesExtent: true)
      let subject = CIImage(cvPixelBuffer: buffer)
      let white = CIImage(color: .white).cropped(to: subject.extent)
      try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
      try context.writePNGRepresentation(of: subject.composited(over: white), to: folder.appendingPathComponent(name + ".png"),
                                         format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
    } catch { print("failed: \(folder.lastPathComponent)/\(name): \(error.localizedDescription)") }
  }
}
