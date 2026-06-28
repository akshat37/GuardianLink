package app.guardianlink.domain.usecase

import android.content.Context
import android.os.Build
import android.telephony.SmsManager
import app.guardianlink.data.repository.ContactRepository
import dagger.hilt.android.qualifiers.ApplicationContext
import java.text.SimpleDateFormat
import java.util.*
import javax.inject.Inject

class SendSmsUseCase @Inject constructor(
    @ApplicationContext private val context: Context,
    private val contactRepository: ContactRepository
) {
    data class SmsResult(
        val totalSent: Int,
        val totalFailed: Int,
        val results: List<ContactResult>
    )

    data class ContactResult(
        val phone: String,
        val success: Boolean,
        val error: String? = null
    )

    suspend fun execute(
        latitude: Double,
        longitude: Double,
        riderName: String,
        incidentType: String = "EMERGENCY"
    ): SmsResult {
        val contacts = contactRepository.getAllContactsOnce()
        if (contacts.isEmpty()) {
            return SmsResult(0, 0, emptyList())
        }

        val mapsLink = "https://maps.google.com/?q=$latitude,$longitude"
        val time = SimpleDateFormat("dd MMM yyyy, hh:mm a", Locale.getDefault()).format(Date())
        val message = buildMessage(riderName, mapsLink, time, incidentType)

        @Suppress("DEPRECATION")
        val smsManager: SmsManager = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            context.getSystemService(SmsManager::class.java)
        } else {
            SmsManager.getDefault()
        }

        val results = contacts.map { contact ->
            try {
                val parts = smsManager.divideMessage(message)
                if (parts.size == 1) {
                    smsManager.sendTextMessage(contact.phone, null, message, null, null)
                } else {
                    smsManager.sendMultipartTextMessage(contact.phone, null, parts, null, null)
                }
                ContactResult(phone = contact.phone, success = true)
            } catch (e: Exception) {
                ContactResult(phone = contact.phone, success = false, error = e.message)
            }
        }

        return SmsResult(
            totalSent = results.count { it.success },
            totalFailed = results.count { !it.success },
            results = results
        )
    }

    private fun buildMessage(name: String, link: String, time: String, type: String): String {
        return "GUARDIANLINK $type ALERT\n" +
               "Rider: $name\n" +
               "Time: $time\n" +
               "Location: $link\n" +
               "Call them or share with police."
    }
}
