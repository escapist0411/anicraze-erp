// Optional reproducible local extraction for website derivatives, macOS 14+.
// No network or source-file writes. Review every mask before publishing it.
// swift -module-cache-path /tmp/anicraze-swift-cache \
//   scripts/extract-catalogue.swift ORIGINALS INVENTORY_JSON MASK_OUTPUT
import AppKit
import Vision
import CoreImage
import CryptoKit

enum ExtractionError: Error, CustomStringConvertible {
    case invalid(String)
    var description: String {
        switch self { case .invalid(let text): return text }
    }
}

func imagePNG(_ buffer: CVPixelBuffer, _ context: CIContext) throws -> Data {
    let image = CIImage(cvPixelBuffer: buffer)
    guard let bitmap = context.createCGImage(image, from: image.extent),
          let data = NSBitmapImageRep(cgImage: bitmap).representation(using: .png, properties: [:]) else {
        throw ExtractionError.invalid("Unable to encode extracted PNG")
    }
    return data
}

func main() throws {
    guard CommandLine.arguments.count == 4 else {
        throw ExtractionError.invalid("Usage: extract-catalogue.swift ORIGINALS INVENTORY_JSON MASK_OUTPUT")
    }
    let source = URL(fileURLWithPath: CommandLine.arguments[1]).standardizedFileURL.resolvingSymlinksInPath()
    let inventoryURL = URL(fileURLWithPath: CommandLine.arguments[2]).standardizedFileURL
    let output = URL(fileURLWithPath: CommandLine.arguments[3]).standardizedFileURL.resolvingSymlinksInPath()
    guard output.path != source.path, !output.path.hasPrefix(source.path + "/") else {
        throw ExtractionError.invalid("Derivative output must be outside the original-image directory")
    }
    guard let inventory = try JSONSerialization.jsonObject(with: Data(contentsOf: inventoryURL)) as? [[String: Any]] else {
        throw ExtractionError.invalid("Inventory must be an array of source metadata")
    }
    guard inventory.count == 64 else {
        throw ExtractionError.invalid("Expected the reviewed 64-source inventory; review any changed source set")
    }
    // Validate the entire inventory before creating even the first derivative.
    var checked: [(index: Int, file: URL, hash: String)] = []
    var indices = Set<Int>()
    for row in inventory {
        guard let index = row["index"] as? Int,
              let filename = row["file"] as? String,
              let expectedHash = row["sha256"] as? String,
              indices.insert(index).inserted else {
            throw ExtractionError.invalid("Invalid or duplicate source inventory entry")
        }
        let file = source.appendingPathComponent(filename).standardizedFileURL.resolvingSymlinksInPath()
        guard file.deletingLastPathComponent().path == source.path else {
            throw ExtractionError.invalid("Source filenames must name files directly inside the supplied directory")
        }
        let actualHash = SHA256.hash(data: try Data(contentsOf: file)).map { String(format: "%02x", $0) }.joined()
        guard actualHash == expectedHash else {
            throw ExtractionError.invalid("Source hash changed at index \(index); original review must be repeated")
        }
        checked.append((index, file, actualHash))
    }
    guard indices == Set(1...64), Set(checked.map { $0.hash }).count == 55 else {
        throw ExtractionError.invalid("Expected indices 1–64 and 55 unique hashes")
    }
    try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
    let context = CIContext()
    var seen = Set<String>()
    var count = 0
    for row in checked.sorted(by: { $0.index < $1.index }) {
        guard seen.insert(row.hash).inserted else { continue }
        let handler = VNImageRequestHandler(url: row.file, options: [:])
        let request = VNGenerateForegroundInstanceMaskRequest()
        try handler.perform([request])
        guard let mask = request.results?.first, !mask.allInstances.isEmpty else {
            throw ExtractionError.invalid("No foreground instances detected at index \(row.index)")
        }
        // All instances are deliberate: sets/packaging must never be reduced to
        // whichever single figure happens to have the largest foreground area.
        let cropped = try mask.generateMaskedImage(ofInstances: mask.allInstances, from: handler, croppedToInstancesExtent: true)
        try imagePNG(cropped, context).write(to: output.appendingPathComponent(String(format: "%02d.png", row.index)), options: .atomic)
        if row.index == 5 || row.index == 18 {
            // Source-coordinate masks allow restricted manual restoration of
            // genuine clear/display bases omitted by automatic segmentation.
            let full = try mask.generateMaskedImage(ofInstances: mask.allInstances, from: handler, croppedToInstancesExtent: false)
            try imagePNG(full, context).write(to: output.appendingPathComponent(String(format: "%02d-full.png", row.index)), options: .atomic)
        }
        count += 1
        print("EXTRACTED \(row.index) — \(mask.allInstances.count) foreground instance(s)")
    }
    guard count == 55 else { throw ExtractionError.invalid("Unexpected extraction count") }
    print("55 unique masks extracted; 9 exact repeated files skipped. Visual mask QA remains required.")
}

do {
    try main()
} catch {
    fputs("Catalogue extraction failed: \(error)\n", stderr)
    exit(1)
}
