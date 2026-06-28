package app.guardianlink

import app.guardianlink.data.repository.ContactRepository
import app.guardianlink.domain.model.Contact
import app.guardianlink.domain.usecase.SendSmsUseCase
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.runTest
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import org.mockito.kotlin.*

@OptIn(ExperimentalCoroutinesApi::class)
class SendSmsUseCaseTest {

    private lateinit var contactRepository: ContactRepository
    private lateinit var useCase: SendSmsUseCase

    private val contacts = listOf(
        Contact("1", "Amit", "9111111111", "Father"),
        Contact("2", "Priya", "9222222222", "Wife")
    )

    @Before
    fun setUp() {
        contactRepository = mock()
        // Note: SmsManager cannot be directly unit-tested on JVM.
        // These tests verify contact loading and message building logic only.
        useCase = SendSmsUseCase(context = mock(), contactRepository = contactRepository)
    }

    @Test
    fun `returns NoContacts result when contact list is empty`() = runTest {
        whenever(contactRepository.getAllContactsOnce()).thenReturn(emptyList())

        val result = useCase.execute(19.0760, 72.8777, "Ajay")

        assertEquals(0, result.totalSent)
        assertEquals(0, result.totalFailed)
        assertTrue(result.results.isEmpty())
    }

    @Test
    fun `SMS message contains GUARDIANLINK and maps link`() = runTest {
        // Test message format via reflection on private method
        val method = SendSmsUseCase::class.java.getDeclaredMethod(
            "buildMessage",
            String::class.java, String::class.java, String::class.java, String::class.java
        )
        method.isAccessible = true
        val msg = method.invoke(useCase, "Ajay", "https://maps.google.com/?q=19.076,72.8777", "10 Jun", "EMERGENCY") as String

        assertTrue(msg.contains("GUARDIANLINK"))
        assertTrue(msg.contains("maps.google.com"))
        assertTrue(msg.length <= 320)
    }

    @Test
    fun `message length is within 320 characters`() = runTest {
        val method = SendSmsUseCase::class.java.getDeclaredMethod(
            "buildMessage",
            String::class.java, String::class.java, String::class.java, String::class.java
        )
        method.isAccessible = true
        val msg = method.invoke(useCase, "Rajesh Kumar Singh", "https://maps.google.com/?q=19.076,72.8777", "28 Jun 2026, 11:30 AM", "EMERGENCY") as String

        assertTrue("Message too long: ${msg.length}", msg.length <= 320)
    }

    @Test
    fun `returns correct counts when no contacts exist`() = runTest {
        whenever(contactRepository.getAllContactsOnce()).thenReturn(emptyList())

        val result = useCase.execute(0.0, 0.0, "Rider")

        assertEquals(0, result.totalSent)
        assertEquals(0, result.totalFailed)
    }
}
