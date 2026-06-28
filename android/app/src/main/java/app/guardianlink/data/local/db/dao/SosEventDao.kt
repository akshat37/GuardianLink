package app.guardianlink.data.local.db.dao

import androidx.room.*
import app.guardianlink.data.local.db.entities.SosEventEntity
import kotlinx.coroutines.flow.Flow

@Dao
interface SosEventDao {

    @Query("SELECT * FROM sos_events ORDER BY createdAt DESC")
    fun getAllEvents(): Flow<List<SosEventEntity>>

    @Insert
    suspend fun insert(event: SosEventEntity)

    @Query("UPDATE sos_events SET synced = 1 WHERE id = :id")
    suspend fun markSynced(id: String)

    @Query("SELECT * FROM sos_events WHERE synced = 0")
    suspend fun getUnsynced(): List<SosEventEntity>

    @Query("UPDATE sos_events SET status = :status WHERE id = :id")
    suspend fun updateStatus(id: String, status: String)

    @Query("SELECT * FROM sos_events WHERE status = 'active' ORDER BY createdAt DESC LIMIT 1")
    suspend fun getLatestActive(): SosEventEntity?
}
