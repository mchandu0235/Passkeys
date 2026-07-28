package com.passkeyauth

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject

class ApiClient(private val baseUrl: String) {
    private val client = OkHttpClient()
    private val jsonMedia = "application/json; charset=utf-8".toMediaType()

    data class User(
        val id: Int,
        val email: String,
        val display_name: String,
        val has_password: Boolean,
        val passkey_count: Int,
    )

    data class AuthResult(val access_token: String, val user: User)

    suspend fun register(email: String, password: String, displayName: String): AuthResult =
        postAuth("/auth/register", JSONObject()
            .put("email", email)
            .put("password", password)
            .put("display_name", displayName))

    suspend fun loginPassword(email: String, password: String): AuthResult =
        postAuth("/auth/login/password", JSONObject().put("email", email).put("password", password))

    suspend fun me(token: String): User = withContext(Dispatchers.IO) {
        val req = Request.Builder()
            .url(baseUrl + "/auth/me")
            .header("Authorization", "Bearer $token")
            .get()
            .build()
        parseUser(execute(req))
    }

    suspend fun passkeyLoginBegin(email: String?): JSONObject = withContext(Dispatchers.IO) {
        val body = JSONObject()
        if (email != null) body.put("email", email)
        postJson("/passkeys/login/begin", body)
    }

    suspend fun passkeyLoginComplete(credential: JSONObject, email: String?): AuthResult {
        val body = JSONObject().put("credential", credential)
        if (email != null) body.put("email", email)
        return postAuth("/passkeys/login/complete", body)
    }

    suspend fun passkeyRegisterBegin(email: String, displayName: String): JSONObject =
        postJson("/passkeys/register/begin", JSONObject().put("email", email).put("display_name", displayName))

    suspend fun passkeyRegisterComplete(email: String, credential: JSONObject): AuthResult =
        postAuth(
            "/passkeys/register/complete",
            JSONObject().put("email", email).put("credential", credential).put("device_name", "Android"),
        )

    suspend fun approveQr(sessionId: String, token: String) = withContext(Dispatchers.IO) {
        val req = Request.Builder()
            .url(baseUrl + "/qr/approve")
            .header("Authorization", "Bearer $token")
            .post(JSONObject().put("session_id", sessionId).toString().toRequestBody(jsonMedia))
            .build()
        execute(req)
        Unit
    }

    private suspend fun postAuth(path: String, body: JSONObject): AuthResult = withContext(Dispatchers.IO) {
        val obj = postJson(path, body)
        AuthResult(
            access_token = obj.getString("access_token"),
            user = parseUser(obj.getJSONObject("user")),
        )
    }

    private suspend fun postJson(path: String, body: JSONObject): JSONObject = withContext(Dispatchers.IO) {
        val req = Request.Builder()
            .url(baseUrl + path)
            .post(body.toString().toRequestBody(jsonMedia))
            .build()
        execute(req)
    }

    private fun execute(req: Request): JSONObject {
        client.newCall(req).execute().use { resp ->
            val text = resp.body?.string().orEmpty()
            if (!resp.isSuccessful) {
                val detail = runCatching { JSONObject(text).optString("detail", text) }.getOrDefault(text)
                throw IllegalStateException(detail.ifBlank { "HTTP ${resp.code}" })
            }
            return if (text.isBlank()) JSONObject() else JSONObject(text)
        }
    }

    private fun parseUser(obj: JSONObject) = User(
        id = obj.getInt("id"),
        email = obj.getString("email"),
        display_name = obj.getString("display_name"),
        has_password = obj.getBoolean("has_password"),
        passkey_count = obj.getInt("passkey_count"),
    )
}
