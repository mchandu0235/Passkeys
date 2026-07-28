package com.passkeyauth

import android.content.Context
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetPublicKeyCredentialOption
import androidx.credentials.PublicKeyCredential
import org.json.JSONObject

/**
 * Android Credential Manager passkey (WebAuthn) helper.
 * Needs Digital Asset Links + real RP ID for production devices.
 */
class PasskeyHelper(private val context: Context) {
    private val manager = CredentialManager.create(context)

    suspend fun authenticate(options: JSONObject): JSONObject {
        val requestJson = options.toString()
        val option = GetPublicKeyCredentialOption(requestJson)
        val request = GetCredentialRequest(listOf(option))
        val result = manager.getCredential(context, request)
        val cred = result.credential as? PublicKeyCredential
            ?: error("Expected public key credential")
        return JSONObject(cred.authenticationResponseJson)
    }

    suspend fun register(options: JSONObject): JSONObject {
        // Registration uses CreatePublicKeyCredentialRequest in full production apps.
        // For this demo, prefer web registration or password; keep API surface ready.
        error("Register passkeys from the web app for this demo, then sign in here.")
    }
}
