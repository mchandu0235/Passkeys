import AuthenticationServices
import Foundation
import UIKit

/// Native WebAuthn / passkeys via AuthenticationServices (iOS 16+).
/// Requires Associated Domains + real RP ID in production; works against configured backend rp_id.
@MainActor
final class PasskeyService: NSObject {
    static let shared = PasskeyService()

    private var continuation: CheckedContinuation<[String: Any], Error>?
    private var anchor: ASPresentationAnchor?

    enum PasskeyError: LocalizedError {
        case cancelled
        case unsupported
        case invalidOptions

        var errorDescription: String? {
            switch self {
            case .cancelled: return "Passkey cancelled"
            case .unsupported: return "Passkeys require iOS 16+"
            case .invalidOptions: return "Invalid WebAuthn options from server"
            }
        }
    }

    func register(options: [String: Any]) async throws -> [String: Any] {
        guard #available(iOS 16.0, *) else { throw PasskeyError.unsupported }
        guard let challengeB64 = options["challenge"] as? String,
              let user = options["user"] as? [String: Any],
              let userIdB64 = user["id"] as? String,
              let rp = options["rp"] as? [String: Any],
              let rpId = rp["id"] as? String,
              let rpName = rp["name"] as? String,
              let userName = user["name"] as? String
        else { throw PasskeyError.invalidOptions }

        let challenge = Data(base64URLEncoded: challengeB64) ?? Data()
        let userId = Data(base64URLEncoded: userIdB64) ?? Data(userIdB64.utf8)
        let provider = ASAuthorizationPlatformPublicKeyCredentialProvider(relyingPartyIdentifier: rpId)
        let request = provider.createCredentialRegistrationRequest(
            challenge: challenge,
            name: userName,
            userID: userId
        )
        // display name
        _ = rpName
        return try await perform(requests: [request])
    }

    func authenticate(options: [String: Any]) async throws -> [String: Any] {
        guard #available(iOS 16.0, *) else { throw PasskeyError.unsupported }
        guard let challengeB64 = options["challenge"] as? String,
              let rpId = options["rpId"] as? String
        else { throw PasskeyError.invalidOptions }

        let challenge = Data(base64URLEncoded: challengeB64) ?? Data()
        let provider = ASAuthorizationPlatformPublicKeyCredentialProvider(relyingPartyIdentifier: rpId)
        let request = provider.createCredentialAssertionRequest(challenge: challenge)

        if let allow = options["allowCredentials"] as? [[String: Any]] {
            request.allowedCredentials = allow.compactMap { item in
                guard let id = item["id"] as? String, let data = Data(base64URLEncoded: id) else { return nil }
                return ASAuthorizationPlatformPublicKeyCredentialDescriptor(credentialID: data)
            }
        }
        return try await perform(requests: [request])
    }

    @available(iOS 16.0, *)
    private func perform(requests: [ASAuthorizationRequest]) async throws -> [String: Any] {
        try await withCheckedThrowingContinuation { cont in
            self.continuation = cont
            let controller = ASAuthorizationController(authorizationRequests: requests)
            controller.delegate = self
            controller.presentationContextProvider = self
            controller.performRequests()
        }
    }
}

@available(iOS 16.0, *)
extension PasskeyService: ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap { $0.windows }
            .first { $0.isKeyWindow } ?? ASPresentationAnchor()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        defer { continuation = nil }
        do {
            if let reg = authorization.credential as? ASAuthorizationPlatformPublicKeyCredentialRegistration {
                let dict: [String: Any] = [
                    "id": reg.credentialID.base64URLEncodedString(),
                    "rawId": reg.credentialID.base64URLEncodedString(),
                    "type": "public-key",
                    "response": [
                        "clientDataJSON": reg.rawClientDataJSON.base64URLEncodedString(),
                        "attestationObject": reg.rawAttestationObject?.base64URLEncodedString() ?? "",
                    ],
                ]
                continuation?.resume(returning: dict)
            } else if let assert = authorization.credential as? ASAuthorizationPlatformPublicKeyCredentialAssertion {
                let dict: [String: Any] = [
                    "id": assert.credentialID.base64URLEncodedString(),
                    "rawId": assert.credentialID.base64URLEncodedString(),
                    "type": "public-key",
                    "response": [
                        "clientDataJSON": assert.rawClientDataJSON.base64URLEncodedString(),
                        "authenticatorData": assert.rawAuthenticatorData.base64URLEncodedString(),
                        "signature": assert.signature.base64URLEncodedString(),
                        "userHandle": assert.userID.base64URLEncodedString(),
                    ],
                ]
                continuation?.resume(returning: dict)
            } else {
                continuation?.resume(throwing: PasskeyError.unsupported)
            }
        }
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        continuation?.resume(throwing: error)
        continuation = nil
    }
}

extension Data {
    init?(base64URLEncoded string: String) {
        var s = string.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        let pad = (4 - s.count % 4) % 4
        s.append(String(repeating: "=", count: pad))
        self.init(base64Encoded: s)
    }

    func base64URLEncodedString() -> String {
        base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }
}
