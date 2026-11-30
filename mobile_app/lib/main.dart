import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/config/app_config.dart';
import 'core/theme/jeevdhara_theme.dart';
import 'core/widgets/jeevdhara_loader.dart';
import 'features/auth/auth_provider.dart';
import 'features/auth/login_screen.dart';
import 'features/home/main_shell.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const ProviderScope(child: JeevDharaApp()));
}

class JeevDharaApp extends ConsumerWidget {
  const JeevDharaApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authControllerProvider);

    return MaterialApp(
      title: AppConfig.appName,
      debugShowCheckedModeBanner: false,
      theme: JeevDharaTheme.darkTheme,
      home: authState.initializing
          ? const Scaffold(
              body: Center(
                child: JeevDharaLoader(
                  size: 76,
                  message: 'Preparing JeevDhara...',
                ),
              ),
            )
          : authState.isAuthenticated
              ? const MainShell()
              : const LoginScreen(),
    );
  }
}
