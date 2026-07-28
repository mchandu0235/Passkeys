import SwiftUI

@main
struct PasskeyAuthApp: App {
    @StateObject private var session = SessionStore()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(session)
                .onOpenURL { url in
                    session.handleDeepLink(url)
                }
        }
    }
}
