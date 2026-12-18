import UIKit
import Capacitor
import AVFoundation
import Speech

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        // MainViewController (below), not CAPBridgeViewController: it is what
        // registers the plugins that live in this app (Dreambound build 109).
        window?.rootViewController = MainViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

// Registers the plugins written inside this app; Capacitor never finds them
// on its own. Kept in this file so no new Xcode project entries are needed.
class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(TalkPermissionPlugin())
    }
}

// TAP TO RECORD (Emerald, Dec 18): the first tap shows Apple's own pop-ups,
// microphone first, then speech recognition, before listening starts.
// Answers "granted", "denied" (either one refused) or "restricted".
@objc(TalkPermissionPlugin)
public class TalkPermissionPlugin: CAPInstancePlugin, CAPBridgedPlugin {
    public let identifier = "TalkPermissionPlugin"
    public let jsName = "TalkPermission"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "request", returnType: CAPPluginReturnPromise)
    ]

    @objc func request(_ call: CAPPluginCall) {
        AVAudioSession.sharedInstance().requestRecordPermission { micOK in
            guard micOK else { call.resolve(["state": "denied"]); return }
            SFSpeechRecognizer.requestAuthorization { status in
                switch status {
                case .authorized: call.resolve(["state": "granted"])
                case .restricted: call.resolve(["state": "restricted"])
                default: call.resolve(["state": "denied"])
                }
            }
        }
    }
}
