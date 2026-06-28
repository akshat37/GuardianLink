package app.guardianlink

import app.guardianlink.data.local.prefs.UserPreferences
import app.guardianlink.data.repository.SosRepository
import app.guardianlink.domain.usecase.GetLocationUseCase
import app.guardianlink.domain.usecase.SendSmsUseCase
import app.guardianlink.domain.usecase.TriggerSosUseCase
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.test.runTest
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import org.mockito.kotlin.*

@OptIn(ExperimentalCoroutinesApi::class)
class TriggerSosUseCaseTest {

    private lateinit var sendSmsUseCase: SendSmsUseCase
    private lateinit var getLocationUseCase: GetLocationUseCase
    private lateinit var sosRepository: SosRepository
    private lateinit var userPreferences: UserPreferences
    private lateinit var useCase: TriggerSosUseCase

    private val testLocation = GetLocationUseCase.LocationResult(19.0760, 72.8777)

    @Before
    fun setUp() {
        sendSmsUseCase = mock()
        getLocationUseCase = mock()
        sosRepository = mock()
        userPreferences = mock()

        useCase = TriggerSosUseCase(
            sendSmsUseCase = sendSmsUseCase,
            getLocationUseCase = getLocationUseCase,
            sosRepository = sosRepository,
            userPreferences = userPreferences,
            context = mock()
        )

        whenever(userPreferences.name).thenReturn(flowOf("Test Rider"))
    }

    @Test
    fun `SMS always fires even when backend throws exception`() = runTest {
        whenever(getLocationUseCase.getCurrentLocation()).thenReturn(testLocation)
        whenever(sendSmsUseCase.execute(any(), any(), any(), any())).thenReturn(
            SendSmsUseCase.SmsResult(2, 0, listOf())
        )
        whenever(sosRepository.syncToBackend(any(), any(), any())).thenThrow(RuntimeException("Network error"))
        whenever(sosRepository.getLatestActive()).thenReturn(null)

        val result = useCase.execute("SOS")

        verify(sendSmsUseCase).execute(any(), any(), any(), any())
        assertTrue(result is TriggerSosUseCase.Result.Success)
    }

    @Test
    fun `returns Error when location is unavailable`() = runTest {
        whenever(getLocationUseCase.getCurrentLocation()).thenThrow(Exception("Location unavailable"))

        val result = useCase.execute("SOS")

        assertTrue(result is TriggerSosUseCase.Result.Error)
    }

    @Test
    fun `backendSynced is true when backend succeeds`() = runTest {
        whenever(getLocationUseCase.getCurrentLocation()).thenReturn(testLocation)
        whenever(sendSmsUseCase.execute(any(), any(), any(), any())).thenReturn(
            SendSmsUseCase.SmsResult(1, 0, listOf())
        )
        whenever(sosRepository.syncToBackend(any(), any(), any())).thenReturn(Unit)
        whenever(sosRepository.getLatestActive()).thenReturn(null)

        val result = useCase.execute("SOS") as TriggerSosUseCase.Result.Success

        assertTrue(result.backendSynced)
    }

    @Test
    fun `backendSynced is false when backend fails but SMS succeeded`() = runTest {
        whenever(getLocationUseCase.getCurrentLocation()).thenReturn(testLocation)
        whenever(sendSmsUseCase.execute(any(), any(), any(), any())).thenReturn(
            SendSmsUseCase.SmsResult(3, 0, listOf(
                SendSmsUseCase.ContactResult("9999999991", true),
                SendSmsUseCase.ContactResult("9999999992", true),
                SendSmsUseCase.ContactResult("9999999993", true)
            ))
        )
        whenever(sosRepository.syncToBackend(any(), any(), any())).thenThrow(RuntimeException("Network down"))
        whenever(sosRepository.getLatestActive()).thenReturn(null)

        val result = useCase.execute("SOS") as TriggerSosUseCase.Result.Success

        assertFalse(result.backendSynced)
        assertEquals(3, result.smsSentCount)
    }

    @Test
    fun `result contains correct smsSentCount`() = runTest {
        whenever(getLocationUseCase.getCurrentLocation()).thenReturn(testLocation)
        whenever(sendSmsUseCase.execute(any(), any(), any(), any())).thenReturn(
            SendSmsUseCase.SmsResult(
                totalSent = 3,
                totalFailed = 0,
                results = listOf(
                    SendSmsUseCase.ContactResult("9999999991", true),
                    SendSmsUseCase.ContactResult("9999999992", true),
                    SendSmsUseCase.ContactResult("9999999993", true)
                )
            )
        )
        whenever(sosRepository.syncToBackend(any(), any(), any())).thenReturn(Unit)
        whenever(sosRepository.getLatestActive()).thenReturn(null)

        val result = useCase.execute("SOS") as TriggerSosUseCase.Result.Success

        assertEquals(3, result.smsSentCount)
    }
}
