package com.passkeyauth

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning

class MainActivity : ComponentActivity() {
    private val vm: AuthViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        handleIntent(intent)
        setContent {
            MaterialTheme {
                Surface(Modifier.fillMaxSize()) {
                    val state by vm.state.collectAsState()
                    if (state.user != null) {
                        HomeScreen(
                            state = state,
                            onLogout = vm::logout,
                            onScan = { launchScanner() },
                            onApprove = { id -> vm.approveQr(id) },
                            onDismissPending = { vm.clearPendingQr() },
                        )
                    } else {
                        AuthScreen(
                            state = state,
                            onLogin = vm::loginPassword,
                            onRegister = vm::register,
                            onPasskeyLogin = vm::loginPasskey,
                            onScan = { launchScanner() },
                            onApprove = { id -> vm.approveQr(id) },
                            onDismissPending = { vm.clearPendingQr() },
                        )
                    }
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleIntent(intent)
    }

    private fun handleIntent(intent: Intent?) {
        val data = intent?.data ?: return
        if (data.scheme == "passkeyauth" && data.host == "qr-login") {
            vm.setPendingQr(data.getQueryParameter("session_id"))
        }
    }

    private fun launchScanner() {
        val options = GmsBarcodeScannerOptions.Builder()
            .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
            .build()
        val scanner = GmsBarcodeScanning.getClient(this, options)
        scanner.startScan()
            .addOnSuccessListener { barcode ->
                val raw = barcode.rawValue ?: return@addOnSuccessListener
                val sessionId = when {
                    raw.startsWith("passkeyauth://") -> {
                        android.net.Uri.parse(raw).getQueryParameter("session_id")
                    }
                    raw.contains("session_id=") -> raw.substringAfter("session_id=").substringBefore("&")
                    else -> null
                }
                vm.setPendingQr(sessionId)
            }
    }
}

@Composable
private fun AuthScreen(
    state: AuthUiState,
    onLogin: (String, String) -> Unit,
    onRegister: (String, String, String) -> Unit,
    onPasskeyLogin: (String?) -> Unit,
    onScan: () -> Unit,
    onApprove: (String) -> Unit,
    onDismissPending: () -> Unit,
) {
    var register by remember { mutableStateOf(false) }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var name by remember { mutableStateOf("") }

    Column(
        Modifier
            .fillMaxSize()
            .padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text("Passkey Auth", style = MaterialTheme.typography.headlineLarge)
        Text(if (register) "Create account" else "Sign in")
        Row {
            FilterChip(selected = !register, onClick = { register = false }, label = { Text("Sign in") })
            Spacer(Modifier.width(8.dp))
            FilterChip(selected = register, onClick = { register = true }, label = { Text("Register") })
        }
        if (register) {
            OutlinedTextField(name, { name = it }, label = { Text("Display name") }, modifier = Modifier.fillMaxWidth())
        }
        OutlinedTextField(email, { email = it }, label = { Text("Email") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(
            password,
            { password = it },
            label = { Text("Password") },
            visualTransformation = PasswordVisualTransformation(),
            modifier = Modifier.fillMaxWidth(),
        )
        Button(
            onClick = {
                if (register) onRegister(email, password, name.ifBlank { email })
                else onLogin(email, password)
            },
            enabled = !state.busy,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(if (register) "Create account" else "Sign in with password")
        }
        OutlinedButton(onClick = { onPasskeyLogin(email.ifBlank { null }) }, enabled = !state.busy, modifier = Modifier.fillMaxWidth()) {
            Text("Sign in with passkey")
        }
        OutlinedButton(onClick = onScan, modifier = Modifier.fillMaxWidth()) {
            Text("Scan web QR")
        }
        state.error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        PendingQrDialog(state.pendingQrSessionId, state.user != null, onApprove, onDismissPending)
    }
}

@Composable
private fun HomeScreen(
    state: AuthUiState,
    onLogout: () -> Unit,
    onScan: () -> Unit,
    onApprove: (String) -> Unit,
    onDismissPending: () -> Unit,
) {
    val user = state.user ?: return
    Column(
        Modifier
            .fillMaxSize()
            .padding(24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text("Welcome, ${user.display_name}", style = MaterialTheme.typography.headlineMedium)
        Text(user.email)
        Text("Passkeys: ${user.passkey_count}")
        Text("Password: ${if (user.has_password) "Yes" else "No"}")
        Button(onClick = onScan, modifier = Modifier.fillMaxWidth()) { Text("Scan web QR to approve") }
        OutlinedButton(onClick = onLogout, modifier = Modifier.fillMaxWidth()) { Text("Sign out") }
        state.error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        PendingQrDialog(state.pendingQrSessionId, true, onApprove, onDismissPending)
    }
}

@Composable
private fun PendingQrDialog(
    sessionId: String?,
    canApprove: Boolean,
    onApprove: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    if (sessionId == null) return
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Approve web login?") },
        text = { Text("Session: $sessionId") },
        confirmButton = {
            if (canApprove) {
                TextButton(onClick = { onApprove(sessionId) }) { Text("Approve") }
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        },
    )
}
