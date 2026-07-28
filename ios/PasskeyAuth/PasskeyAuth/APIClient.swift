import Foundation

struct APIClient {
    // Simulator → Mac localhost. Physical device: use your Mac LAN IP.
    var baseURL = URL(string: ProcessInfo.processInfo.environment["API_BASE"] ?? "http://127.0.0.1:8001/api")!

    struct User: Codable {
        let id: Int
        let email: String
        let display_name: String
        let has_password: Bool
        let passkey_count: Int
    }

    struct AuthResult: Codable {
        let access_token: String
        let token_type: String
        let user: User
    }

    struct Message: Codable {
        let message: String
    }

    enum APIError: LocalizedError {
        case server(String)
        case badResponse

        var errorDescription: String? {
            switch self {
            case .server(let msg): return msg
            case .badResponse: return "Unexpected server response"
            }
        }
    }

    func register(email: String, password: String, displayName: String) async throws -> AuthResult {
        try await post("/auth/register", body: [
            "email": email,
            "password": password,
            "display_name": displayName,
        ])
    }

    func loginPassword(email: String, password: String) async throws -> AuthResult {
        try await post("/auth/login/password", body: [
            "email": email,
            "password": password,
        ])
    }

    func me(token: String) async throws -> User {
        try await get("/auth/me", token: token)
    }

    func passkeyRegisterBegin(email: String, displayName: String) async throws -> [String: Any] {
        try await postDict("/passkeys/register/begin", body: [
            "email": email,
            "display_name": displayName,
        ])
    }

    func passkeyRegisterComplete(email: String, credential: [String: Any], deviceName: String) async throws -> AuthResult {
        try await post("/passkeys/register/complete", body: [
            "email": email,
            "credential": credential,
            "device_name": deviceName,
        ])
    }

    func passkeyLoginBegin(email: String?) async throws -> [String: Any] {
        var body: [String: Any] = [:]
        if let email { body["email"] = email }
        return try await postDict("/passkeys/login/begin", body: body)
    }

    func passkeyLoginComplete(credential: [String: Any], email: String?) async throws -> AuthResult {
        var body: [String: Any] = ["credential": credential]
        if let email { body["email"] = email }
        return try await post("/passkeys/login/complete", body: body)
    }

    func approveQR(sessionId: String, token: String) async throws {
        let _: Message = try await post("/qr/approve", body: ["session_id": sessionId], token: token)
    }

    private func get<T: Decodable>(_ path: String, token: String) async throws -> T {
        var req = URLRequest(url: baseURL.appendingPathComponent(path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))))
        // Fix path joining
        req = URLRequest(url: URL(string: baseURL.absoluteString + path)!)
        req.httpMethod = "GET"
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        return try await decode(req)
    }

    private func post<T: Decodable>(_ path: String, body: [String: Any], token: String? = nil) async throws -> T {
        let data = try JSONSerialization.data(withJSONObject: body)
        var req = URLRequest(url: URL(string: baseURL.absoluteString + path)!)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let token {
            req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        req.httpBody = data
        return try await decode(req)
    }

    private func postDict(_ path: String, body: [String: Any]) async throws -> [String: Any] {
        var req = URLRequest(url: URL(string: baseURL.absoluteString + path)!)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONSerialization.data(withJSONObject: body)
        let (data, response) = try await URLSession.shared.data(for: req)
        guard let http = response as? HTTPURLResponse else { throw APIError.badResponse }
        if !(200..<300).contains(http.statusCode) {
            throw APIError.server(Self.extractError(data))
        }
        guard let dict = try JSONSerialization.jsonObject(with: data) as? [String: Any] else {
            throw APIError.badResponse
        }
        return dict
    }

    private func decode<T: Decodable>(_ req: URLRequest) async throws -> T {
        let (data, response) = try await URLSession.shared.data(for: req)
        guard let http = response as? HTTPURLResponse else { throw APIError.badResponse }
        if !(200..<300).contains(http.statusCode) {
            throw APIError.server(Self.extractError(data))
        }
        return try JSONDecoder().decode(T.self, from: data)
    }

    private static func extractError(_ data: Data) -> String {
        if let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
           let detail = obj["detail"] as? String {
            return detail
        }
        return String(data: data, encoding: .utf8) ?? "Request failed"
    }
}
