package com.passkeyauth

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class AuthUiState(
    val user: ApiClient.User? = null,
    val token: String? = null,
    val busy: Boolean = false,
    val error: String? = null,
    val pendingQrSessionId: String? = null,
)

class AuthViewModel(app: Application) : AndroidViewModel(app) {
    private val prefs = app.getSharedPreferences("passkey_auth", 0)
    private val client = ApiClient(BuildConfig.API_BASE)
    private val passkeys = PasskeyHelper(app)

    private val _state = MutableStateFlow(AuthUiState(token = prefs.getString("token", null)))
    val state: StateFlow<AuthUiState> = _state.asStateFlow()

    init {
        _state.value.token?.let { token ->
            viewModelScope.launch {
                runCatching { client.me(token) }
                    .onSuccess { user -> _state.update { it.copy(user = user) } }
                    .onFailure { logout() }
            }
        }
    }

    fun setPendingQr(sessionId: String?) {
        _state.update { it.copy(pendingQrSessionId = sessionId) }
    }

    fun clearPendingQr() {
        _state.update { it.copy(pendingQrSessionId = null) }
    }

    fun logout() {
        prefs.edit().remove("token").apply()
        _state.update { AuthUiState() }
    }

    fun loginPassword(email: String, password: String) = run {
        val result = client.loginPassword(email, password)
        apply(result)
    }

    fun register(email: String, password: String, displayName: String) = run {
        val result = client.register(email, password, displayName)
        apply(result)
    }

    fun loginPasskey(email: String?) = run {
        val options = client.passkeyLoginBegin(email)
        val assertion = passkeys.authenticate(options)
        val result = client.passkeyLoginComplete(assertion, email)
        apply(result)
    }

    fun approveQr(sessionId: String) = run {
        val token = _state.value.token ?: error("Sign in on this device first")
        client.approveQr(sessionId, token)
        _state.update { it.copy(pendingQrSessionId = null, error = null) }
    }

    private fun apply(result: ApiClient.AuthResult) {
        prefs.edit().putString("token", result.access_token).apply()
        _state.update {
            it.copy(token = result.access_token, user = result.user, error = null, busy = false)
        }
    }

    private fun run(block: suspend () -> Unit) {
        viewModelScope.launch {
            _state.update { it.copy(busy = true, error = null) }
            try {
                block()
            } catch (e: Exception) {
                _state.update { it.copy(error = e.message ?: "Failed", busy = false) }
            } finally {
                _state.update { it.copy(busy = false) }
            }
        }
    }
}
