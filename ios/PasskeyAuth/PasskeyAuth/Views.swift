import SwiftUI
import AVFoundation
import UIKit

struct RootView: View {
    @EnvironmentObject private var session: SessionStore

    var body: some View {
        Group {
            if session.isAuthenticated {
                HomeView()
            } else {
                AuthView()
            }
        }
        .alert("Error", isPresented: Binding(
            get: { session.errorMessage != nil },
            set: { if !$0 { session.errorMessage = nil } }
        )) {
            Button("OK", role: .cancel) { session.errorMessage = nil }
        } message: {
            Text(session.errorMessage ?? "")
        }
        .sheet(item: Binding(
            get: { session.pendingQRSessionId.map(IdentifiedSession.init) },
            set: { session.pendingQRSessionId = $0?.id }
        )) { item in
            QRApproveSheet(sessionId: item.id)
                .environmentObject(session)
        }
    }
}

private struct IdentifiedSession: Identifiable {
    let id: String
}

struct AuthView: View {
    @EnvironmentObject private var session: SessionStore
    @State private var mode = 0
    @State private var email = ""
    @State private var password = ""
    @State private var displayName = ""
    @State private var showScanner = false

    var body: some View {
        NavigationStack {
            Form {
                Picker("Mode", selection: $mode) {
                    Text("Sign in").tag(0)
                    Text("Register").tag(1)
                }
                .pickerStyle(.segmented)

                if mode == 1 {
                    TextField("Display name", text: $displayName)
                }
                TextField("Email", text: $email)
                    .textInputAutocapitalization(.never)
                    .keyboardType(.emailAddress)
                SecureField("Password", text: $password)

                Button(mode == 0 ? "Sign in with password" : "Create account") {
                    Task {
                        if mode == 0 {
                            await session.loginPassword(email: email, password: password)
                        } else {
                            await session.register(
                                email: email,
                                password: password,
                                displayName: displayName.isEmpty ? email : displayName
                            )
                        }
                    }
                }
                .disabled(session.isBusy || email.isEmpty || password.count < 8)

                Button("Sign in with passkey") {
                    Task { await session.loginWithPasskey(email: email.isEmpty ? nil : email) }
                }
                .disabled(session.isBusy)

                if mode == 1 {
                    Button("Register passkey") {
                        Task {
                            await session.registerPasskey(
                                email: email,
                                displayName: displayName.isEmpty ? email : displayName
                            )
                        }
                    }
                    .disabled(session.isBusy || email.isEmpty)
                }

                Section("Web QR login") {
                    Button("Scan QR to approve web login") { showScanner = true }
                }
            }
            .navigationTitle("Passkey Auth")
            .sheet(isPresented: $showScanner) {
                QRScannerView { code in
                    showScanner = false
                    if let url = URL(string: code) {
                        session.handleDeepLink(url)
                    } else if code.contains("session_id=") {
                        let id = code.components(separatedBy: "session_id=").last?.components(separatedBy: "&").first
                        session.pendingQRSessionId = id
                    }
                }
            }
        }
    }
}

struct HomeView: View {
    @EnvironmentObject private var session: SessionStore
    @State private var showScanner = false

    var body: some View {
        NavigationStack {
            List {
                if let user = session.user {
                    Section("Account") {
                        LabeledContent("Name", value: user.display_name)
                        LabeledContent("Email", value: user.email)
                        LabeledContent("Passkeys", value: "\(user.passkey_count)")
                        LabeledContent("Password", value: user.has_password ? "Yes" : "No")
                    }
                }
                Section("Cross-device") {
                    Button("Scan web QR to approve login") { showScanner = true }
                }
                Button("Sign out", role: .destructive) { session.logout() }
            }
            .navigationTitle("Home")
            .sheet(isPresented: $showScanner) {
                QRScannerView { code in
                    showScanner = false
                    if let url = URL(string: code) {
                        session.handleDeepLink(url)
                    }
                }
            }
        }
    }
}

struct QRApproveSheet: View {
    @EnvironmentObject private var session: SessionStore
    let sessionId: String
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            VStack(spacing: 20) {
                Text("Approve web login?")
                    .font(.title2.bold())
                Text("Session\n\(sessionId)")
                    .font(.footnote.monospaced())
                    .multilineTextAlignment(.center)
                    .foregroundStyle(.secondary)
                if session.isAuthenticated {
                    Button("Approve") {
                        Task {
                            await session.approveQR(sessionId: sessionId)
                            dismiss()
                        }
                    }
                    .buttonStyle(.borderedProminent)
                } else {
                    Text("Sign in on this device first, then approve.")
                        .foregroundStyle(.secondary)
                }
                Button("Cancel", role: .cancel) {
                    session.pendingQRSessionId = nil
                    dismiss()
                }
            }
            .padding()
            .navigationTitle("QR Login")
        }
    }
}

struct QRScannerView: UIViewControllerRepresentable {
    var onCode: (String) -> Void

    func makeUIViewController(context: Context) -> ScannerVC {
        let vc = ScannerVC()
        vc.onCode = onCode
        return vc
    }

    func updateUIViewController(_ uiViewController: ScannerVC, context: Context) {}
}

final class ScannerVC: UIViewController, AVCaptureMetadataOutputObjectsDelegate {
    var onCode: ((String) -> Void)?
    private let session = AVCaptureSession()
    private var handled = false

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        guard let device = AVCaptureDevice.default(for: .video),
              let input = try? AVCaptureDeviceInput(device: device),
              session.canAddInput(input) else { return }
        session.addInput(input)
        let output = AVCaptureMetadataOutput()
        guard session.canAddOutput(output) else { return }
        session.addOutput(output)
        output.setMetadataObjectsDelegate(self, queue: .main)
        output.metadataObjectTypes = [.qr]
        let preview = AVCaptureVideoPreviewLayer(session: session)
        preview.frame = view.layer.bounds
        preview.videoGravity = .resizeAspectFill
        view.layer.addSublayer(preview)
        DispatchQueue.global(qos: .userInitiated).async { self.session.startRunning() }
    }

    func metadataOutput(_ output: AVCaptureMetadataOutput, didOutput metadataObjects: [AVMetadataObject], from connection: AVCaptureConnection) {
        guard !handled,
              let obj = metadataObjects.first as? AVMetadataMachineReadableCodeObject,
              let value = obj.stringValue else { return }
        handled = true
        session.stopRunning()
        onCode?(value)
    }
}
