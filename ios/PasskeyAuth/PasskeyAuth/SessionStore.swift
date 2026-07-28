import Foundation
import Combine

@MainActor
final class SessionStore: ObservableObject {
    @Published var token: String?
    @Published var user: APIClient.User?
    @Published var pendingQRSessionId: String?
    @Published var errorMessage: String?
    @Published var isBusy = false

    private let client = APIClient()
    private let tokenKey = "passkey_auth_token"

    init() {
        token = UserDefaults.standard.string(forKey: tokenKey)
        if token != nil {
            Task { await refreshMe() }
        }
    }

    var isAuthenticated: Bool { user != nil }

    func apply(_ result: APIClient.AuthResult) {
        token = result.access_token
        user = result.user
        UserDefaults.standard.set(result.access_token, forKey: tokenKey)
    }

    func logout() {
        token = nil
        user = nil
        UserDefaults.standard.removeObject(forKey: tokenKey)
    }

    func handleDeepLink(_ url: URL) {
        // passkeyauth://qr-login?session_id=...
        guard url.scheme == "passkeyauth",
              url.host == "qr-login",
              let comps = URLComponents(url: url, resolvingAgainstBaseURL: false),
              let sessionId = comps.queryItems?.first(where: { $0.name == "session_id" })?.value
        else { return }
        pendingQRSessionId = sessionId
    }

    func refreshMe() async {
        guard let token else { return }
        do {
            user = try await client.me(token: token)
        } catch {
            logout()
        }
    }

    func loginPassword(email: String, password: String) async {
        await run {
            let result = try await client.loginPassword(email: email, password: password)
            apply(result)
        }
    }

    func register(email: String, password: String, displayName: String) async {
        await run {
            let result = try await client.register(email: email, password: password, displayName: displayName)
            apply(result)
        }
    }

    func loginWithPasskey(email: String?) async {
        await run {
            let begin = try await client.passkeyLoginBegin(email: email)
            let assertion = try await PasskeyService.shared.authenticate(options: begin)
            let result = try await client.passkeyLoginComplete(credential: assertion, email: email)
            apply(result)
        }
    }

    func registerPasskey(email: String, displayName: String) async {
        await run {
            let begin = try await client.passkeyRegisterBegin(email: email, displayName: displayName)
            let attestation = try await PasskeyService.shared.register(options: begin)
            let result = try await client.passkeyRegisterComplete(
                email: email,
                credential: attestation,
                deviceName: "iPhone"
            )
            apply(result)
        }
    }

    func approveQR(sessionId: String) async {
        guard let token else {
            errorMessage = "Sign in on this device first, then approve the QR login."
            return
        }
        await run {
            try await client.approveQR(sessionId: sessionId, token: token)
            pendingQRSessionId = nil
        }
    }

    private func run(_ work: () async throws -> Void) async {
        isBusy = true
        errorMessage = nil
        defer { isBusy = false }
        do {
            try await work()
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}
