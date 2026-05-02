import AVFoundation
import ExpoModulesCore

// Streams 16 kHz, 16-bit, mono PCM frames from the iOS microphone to JS at a
// configurable cadence. Designed for real-time STT clients (Deepgram et al)
// that expect linear16 over a websocket.
public class PcmAudioModule: Module {
  private let engine = AVAudioEngine()
  private var converter: AVAudioConverter?
  private var targetFormat: AVAudioFormat?
  private var bufferMs: Int = 100
  private var sampleRate: Double = 16000

  public func definition() -> ModuleDefinition {
    Name("PcmAudio")

    Events("onFrame")

    AsyncFunction("requestPermissions") { (promise: Promise) in
      AVAudioApplication.requestRecordPermission { granted in
        promise.resolve(granted)
      }
    }

    AsyncFunction("getPermissionStatus") { () -> String in
      switch AVAudioApplication.shared.recordPermission {
      case .granted: return "granted"
      case .denied: return "denied"
      case .undetermined: return "undetermined"
      @unknown default: return "undetermined"
      }
    }

    AsyncFunction("start") { (sampleRate: Double, bufferMs: Int) in
      try self.startEngine(sampleRate: sampleRate, bufferMs: bufferMs)
    }

    AsyncFunction("stop") {
      self.stopEngine()
    }

    OnDestroy {
      self.stopEngine()
    }
  }

  private func startEngine(sampleRate: Double, bufferMs: Int) throws {
    self.sampleRate = sampleRate
    self.bufferMs = bufferMs

    let session = AVAudioSession.sharedInstance()
    try session.setCategory(
      .playAndRecord,
      mode: .measurement,
      options: [.allowBluetooth, .defaultToSpeaker, .mixWithOthers]
    )
    try session.setActive(true, options: .notifyOthersOnDeactivation)

    let input = engine.inputNode
    let inputFormat = input.outputFormat(forBus: 0)

    guard let target = AVAudioFormat(
      commonFormat: .pcmFormatInt16,
      sampleRate: sampleRate,
      channels: 1,
      interleaved: true
    ) else {
      throw Exception(name: "PcmAudio", description: "Unable to build target PCM format")
    }
    self.targetFormat = target
    self.converter = AVAudioConverter(from: inputFormat, to: target)

    // Tap with a buffer roughly matching bufferMs at the input format's sample rate.
    let bufferFrames = AVAudioFrameCount(inputFormat.sampleRate * Double(bufferMs) / 1000.0)
    input.removeTap(onBus: 0)
    input.installTap(onBus: 0, bufferSize: bufferFrames, format: inputFormat) { [weak self] buffer, time in
      self?.handleBuffer(buffer, capturedAt: time.sampleTime)
    }

    engine.prepare()
    try engine.start()
  }

  private func stopEngine() {
    engine.inputNode.removeTap(onBus: 0)
    if engine.isRunning { engine.stop() }
    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    converter = nil
    targetFormat = nil
  }

  private func handleBuffer(_ buffer: AVAudioPCMBuffer, capturedAt: Int64) {
    guard let converter = self.converter, let target = self.targetFormat else { return }

    let ratio = target.sampleRate / buffer.format.sampleRate
    let outCapacity = AVAudioFrameCount(Double(buffer.frameLength) * ratio + 1024)
    guard let outBuffer = AVAudioPCMBuffer(pcmFormat: target, frameCapacity: outCapacity) else {
      return
    }

    var error: NSError?
    var consumed = false
    let status = converter.convert(to: outBuffer, error: &error) { _, outStatus in
      if consumed {
        outStatus.pointee = .noDataNow
        return nil
      }
      consumed = true
      outStatus.pointee = .haveData
      return buffer
    }

    if status == .error || outBuffer.frameLength == 0 { return }

    let frames = Int(outBuffer.frameLength)
    guard let int16Channel = outBuffer.int16ChannelData?[0] else { return }

    // Compute RMS in [0,1] using the int16 range.
    var sumSquares: Double = 0
    for i in 0..<frames {
      let s = Double(int16Channel[i]) / 32768.0
      sumSquares += s * s
    }
    let rms = frames > 0 ? sqrt(sumSquares / Double(frames)) : 0

    let byteCount = frames * MemoryLayout<Int16>.size
    let data = Data(bytes: int16Channel, count: byteCount)
    let base64 = data.base64EncodedString()

    sendEvent("onFrame", [
      "pcm": base64,
      "frames": frames,
      "rms": rms,
      "capturedAt": CFAbsoluteTimeGetCurrent(),
    ])
  }
}
