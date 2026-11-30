import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/config/app_config.dart';
import '../../core/theme/jeevdhara_theme.dart';
import '../../core/widgets/jeevdhara_loader.dart';
import 'auth_provider.dart';
import 'register_screen.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  bool _obscure = true;

  @override
  void dispose() {
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    await ref.read(authControllerProvider.notifier).login(
          email: _emailCtrl.text,
          password: _passwordCtrl.text,
        );
  }

  Future<void> _showServerSettings() async {
    final api = ref.read(apiClientProvider);
    final ctrl = TextEditingController(text: api.baseUrl);
    String? healthStatus;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          backgroundColor: JeevDharaColors.surface,
          title: const Text('Backend Server (LAN IPv4)'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Enter your Windows PC LAN IPv4 address (e.g. http://10.13.49.107:8000/api). Phone and PC must share the same Wi-Fi.',
                style: TextStyle(fontSize: 12, color: JeevDharaColors.muted),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: ctrl,
                decoration: const InputDecoration(
                  labelText: 'API Base URL',
                  hintText: 'http://10.13.49.107:8000/api',
                ),
              ),
              if (healthStatus != null) ...[
                const SizedBox(height: 10),
                Text(
                  healthStatus!,
                  style: TextStyle(
                    fontSize: 12,
                    color: healthStatus!.startsWith('Connected')
                        ? JeevDharaColors.tealBright
                        : JeevDharaColors.crimsonBright,
                  ),
                ),
              ],
            ],
          ),
          actions: [
            TextButton(
              onPressed: () async {
                await api.setBaseUrl(ctrl.text);
                try {
                  final h = await api.getHealth();
                  setDialogState(() {
                    healthStatus =
                        'Connected: ${h['status']} (DB: ${h['database']})';
                  });
                } catch (e) {
                  setDialogState(() {
                    healthStatus = e.toString();
                  });
                }
              },
              child: const Text('Save & Test'),
            ),
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('Close'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _showForgotPassword() async {
    final ctrl = TextEditingController(text: _emailCtrl.text.trim());
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: JeevDharaColors.surface,
        title: const Text('Reset Password'),
        content: TextField(
          controller: ctrl,
          keyboardType: TextInputType.emailAddress,
          decoration: const InputDecoration(labelText: 'Account Email'),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () async {
              final ok = await ref
                  .read(authControllerProvider.notifier)
                  .sendPasswordReset(ctrl.text);
              if (ctx.mounted) Navigator.of(ctx).pop();
              if (mounted && ok) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(
                    content: Text('Password reset email sent if account exists.'),
                  ),
                );
              }
            },
            child: const Text('Send Link'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authControllerProvider);

    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Image.asset('assets/logo.png', height: 28),
                        const SizedBox(width: 10),
                        const Text(
                          'JEEVDHARA©',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.2,
                          ),
                        ),
                      ],
                    ),
                    IconButton(
                      tooltip: 'Backend Server Settings',
                      onPressed: _showServerSettings,
                      icon: const Icon(Icons.dns_outlined, color: JeevDharaColors.muted),
                    ),
                  ],
                ),
                const SizedBox(height: 44),
                const Text(
                  'EVERY DROP CARRIES LIFE.',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 2.2,
                    color: JeevDharaColors.crimsonBright,
                  ),
                ),
                const SizedBox(height: 10),
                Text(
                  'Sign In',
                  style: Theme.of(context).textTheme.displayLarge,
                ),
                const SizedBox(height: 8),
                const Text(
                  'Access your shared donor, hospital, or blood-centre account.',
                  style: TextStyle(color: JeevDharaColors.muted, fontSize: 14),
                ),
                const SizedBox(height: 32),

                if (authState.error != null) ...[
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: JeevDharaColors.burgundy.withValues(alpha: 0.25),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(
                        color: JeevDharaColors.crimsonBright.withValues(alpha: 0.45),
                      ),
                    ),
                    child: Text(
                      authState.error!,
                      style: const TextStyle(color: Color(0xFFFCA5A5), fontSize: 12),
                    ),
                  ),
                  const SizedBox(height: 20),
                ],

                if (authState.busy)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 40),
                    child: Center(
                      child: JeevDharaLoader(message: 'Authenticating session...'),
                    ),
                  )
                else ...[
                  TextFormField(
                    controller: _emailCtrl,
                    keyboardType: TextInputType.emailAddress,
                    decoration: const InputDecoration(
                      labelText: 'Email Address',
                      prefixIcon: Icon(Icons.mail_outline),
                    ),
                    validator: (v) {
                      if (v == null || !v.contains('@')) {
                        return 'Enter a valid email address';
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _passwordCtrl,
                    obscureText: _obscure,
                    decoration: InputDecoration(
                      labelText: 'Password',
                      prefixIcon: const Icon(Icons.lock_outline),
                      suffixIcon: IconButton(
                        onPressed: () => setState(() => _obscure = !_obscure),
                        icon: Icon(_obscure ? Icons.visibility_off : Icons.visibility),
                      ),
                    ),
                    validator: (v) {
                      if (v == null || v.length < 6) {
                        return 'Password must be at least 6 characters';
                      }
                      return null;
                    },
                  ),
                  Align(
                    alignment: Alignment.centerRight,
                    child: TextButton(
                      onPressed: _showForgotPassword,
                      child: const Text(
                        'Forgot password?',
                        style: TextStyle(color: JeevDharaColors.muted, fontSize: 12),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: _submit,
                      child: const Text('SIGN IN'),
                    ),
                  ),
                ],

                const SizedBox(height: 28),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Text(
                      'New to ${AppConfig.appName}? ',
                      style: TextStyle(color: JeevDharaColors.muted, fontSize: 13),
                    ),
                    GestureDetector(
                      onTap: () {
                        Navigator.of(context).push(
                          MaterialPageRoute(builder: (_) => const RegisterScreen()),
                        );
                      },
                      child: const Text(
                        'Create Account',
                        style: TextStyle(
                          color: JeevDharaColors.crimsonBright,
                          fontWeight: FontWeight.w700,
                          fontSize: 13,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
