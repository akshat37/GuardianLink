package app.guardianlink.presentation.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val DarkColorScheme = darkColorScheme(
    primary = Red700,
    onPrimary = White,
    secondary = Green500,
    onSecondary = White,
    background = Grey900,
    onBackground = White,
    surface = Grey800,
    onSurface = White,
    error = Red400,
    onError = White,
    surfaceVariant = Grey800,
    onSurfaceVariant = GreyText,
    outline = GreyText
)

@Composable
fun GuardianLinkTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = DarkColorScheme,
        typography = Typography,
        content = content
    )
}
