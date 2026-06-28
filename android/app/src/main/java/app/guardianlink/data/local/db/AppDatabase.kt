package app.guardianlink.data.local.db

import androidx.room.Database
import androidx.room.RoomDatabase
import app.guardianlink.data.local.db.dao.ContactDao
import app.guardianlink.data.local.db.dao.SosEventDao
import app.guardianlink.data.local.db.entities.ContactEntity
import app.guardianlink.data.local.db.entities.SosEventEntity

@Database(
    entities = [ContactEntity::class, SosEventEntity::class],
    version = 1,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun contactDao(): ContactDao
    abstract fun sosEventDao(): SosEventDao

    companion object {
        const val DATABASE_NAME = "guardianlink.db"
    }
}
