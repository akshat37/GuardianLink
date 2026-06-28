package app.guardianlink.di

import android.content.Context
import androidx.room.Room
import app.guardianlink.data.local.db.AppDatabase
import app.guardianlink.data.local.db.dao.ContactDao
import app.guardianlink.data.local.db.dao.SosEventDao
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object DatabaseModule {

    @Provides
    @Singleton
    fun provideDatabase(@ApplicationContext context: Context): AppDatabase =
        Room.databaseBuilder(context, AppDatabase::class.java, AppDatabase.DATABASE_NAME)
            .fallbackToDestructiveMigration()
            .build()

    @Provides
    fun provideContactDao(db: AppDatabase): ContactDao = db.contactDao()

    @Provides
    fun provideSosEventDao(db: AppDatabase): SosEventDao = db.sosEventDao()
}
