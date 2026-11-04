// Optional local asset-preparation utility, macOS 14+. No network calls.
// swift -module-cache-path /tmp/anicraze-swift-cache scripts/extract-cutouts.swift ORIGINALS docs/asset-inventory.json OUTPUT
import AppKit
import Vision
import CoreImage

guard CommandLine.arguments.count == 4 else {
    print("Usage: extract-cutouts.swift ORIGINALS INVENTORY_JSON DERIVATIVE_OUTPUT")
    exit(1)
}
let source=URL(fileURLWithPath: CommandLine.arguments[1]).standardizedFileURL
let out=URL(fileURLWithPath: CommandLine.arguments[3]).standardizedFileURL
guard !out.path.hasPrefix(source.path) else {
    print("Derivative output must be outside the original asset directory")
    exit(1)
}
let rows=try JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[2]))) as! [[String:Any]]
try FileManager.default.createDirectory(at:out,withIntermediateDirectories:true)
let context=CIContext()
for index in [1,2,5,10,13,18,30,39,42,64] {
    guard let row=rows.first(where:{$0["index"] as? Int == index}),let name=row["file"] as? String else {continue}
    let handler=VNImageRequestHandler(url:source.appendingPathComponent(name),options:[:])
    let request=VNGenerateForegroundInstanceMaskRequest()
    try handler.perform([request])
    guard let result=request.results?.first else {continue}
    var best:(Int,Double)?=nil
    for instance in result.allInstances {
        let mask=try result.generateScaledMaskForImage(forInstances:IndexSet(integer:instance),from:handler)
        CVPixelBufferLockBaseAddress(mask,.readOnly)
        let w=CVPixelBufferGetWidth(mask),h=CVPixelBufferGetHeight(mask),stride=CVPixelBufferGetBytesPerRow(mask)/4
        let pixels=CVPixelBufferGetBaseAddress(mask)!.assumingMemoryBound(to:Float.self)
        var score=0.0
        for y in Swift.stride(from:h/8,to:h*7/8,by:4) {
            for x in Swift.stride(from:w/5,to:w*4/5,by:4) {score+=Double(pixels[y*stride+x])}
        }
        CVPixelBufferUnlockBaseAddress(mask,.readOnly)
        if best == nil || score > best!.1 {best=(instance,score)}
    }
    guard let best=best else {continue}
    let buffer=try result.generateMaskedImage(ofInstances:IndexSet(integer:best.0),from:handler,croppedToInstancesExtent:true)
    let ci=CIImage(cvPixelBuffer:buffer)
    let bitmap=NSBitmapImageRep(cgImage:context.createCGImage(ci,from:ci.extent)!)
    try bitmap.representation(using:.png,properties:[:])!.write(to:out.appendingPathComponent(String(format:"%02d.png",index)))
    print("Extracted",index)
}
