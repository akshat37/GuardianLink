package app.guardianlink.domain.model

data class SosEvent(
    val id: String,
    val latitude: Double,
    val longitude: Double,
    val incidentType: String,
    val status: String,
    val smsSent: Boolean,
    val smsSentTo: List<String>,
    val createdAt: Long
)
