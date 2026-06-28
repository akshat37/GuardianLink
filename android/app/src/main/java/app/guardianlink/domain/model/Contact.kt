package app.guardianlink.domain.model

data class Contact(
    val id: String,
    val name: String,
    val phone: String,
    val relationship: String?
)
