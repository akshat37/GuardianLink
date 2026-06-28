package app.guardianlink.data.local.db.entities

import androidx.room.Entity
import androidx.room.PrimaryKey
import java.util.UUID

@Entity(tableName = "sos_events")
data class SosEventEntity(
    @PrimaryKey val id: String = UUID.randomUUID().toString(),
    val latitude: Double,
    val longitude: Double,
    val incidentType: String,
    val status: String = "active",
    val smsSent: Boolean = false,
    val smsSentTo: String?,
    val synced: Boolean = false,
    val createdAt: Long = System.currentTimeMillis()
)
