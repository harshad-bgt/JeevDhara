import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/theme/jeevdhara_theme.dart';
import '../../core/widgets/jeevdhara_loader.dart';
import 'auth_provider.dart';

class RegisterScreen extends ConsumerStatefulWidget {
  const RegisterScreen({super.key});

  @override
  ConsumerState<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _locationCtrl = TextEditingController();
  final _regNoCtrl = TextEditingController();

  String _role = 'donor'; // Public roles only: donor, hospital, bloodbank
  String _bloodGroup = 'O+';

  static const _bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    _phoneCtrl.dispose();
    _locationCtrl.dispose();
    _regNoCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;

    final payload = <String, dynamic>{
      'role': _role,
      'name': _nameCtrl.text.trim(),
      'phone': _phoneCtrl.text.trim(),
      'location': _locationCtrl.text.trim(),
      if (_role == 'donor') 'bloodGroup': _bloodGroup,
      if (_role == 'hospital') ...{
        'hospitalName': _nameCtrl.text.trim(),
        'registrationNumber': _regNoCtrl.text.trim(),
      },
      if (_role == 'bloodbank') ...{
        'bloodBankName': _nameCtrl.text.trim(),
        'licenseNumber': _regNoCtrl.text.trim(),
      },
    };

    final ok = await ref.read(authControllerProvider.notifier).register(
          email: _emailCtrl.text,
          password: _passwordCtrl.text,
          profilePayload: payload,
        );
    if (ok && mounted) {
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authControllerProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Join JeevDhara')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'SELECT ACCOUNT ROLE',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.8,
                    color: JeevDharaColors.crimsonBright,
                  ),
                ),
                const SizedBox(height: 12),
                SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'donor', label: Text('Donor')),
                    ButtonSegment(value: 'hospital', label: Text('Hospital')),
                    ButtonSegment(value: 'bloodbank', label: Text('Centre')),
                  ],
                  selected: {_role},
                  onSelectionChanged: (s) => setState(() => _role = s.first),
                ),
                const SizedBox(height: 24),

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
                  const SizedBox(height: 16),
                ],

                TextFormField(
                  controller: _nameCtrl,
                  decoration: InputDecoration(
                    labelText: _role == 'donor'
                        ? 'Full Name'
                        : _role == 'hospital'
                            ? 'Hospital Name'
                            : 'Blood Centre Name',
                  ),
                  validator: (v) =>
                      (v == null || v.trim().length < 2) ? 'Name is required' : null,
                ),
                const SizedBox(height: 14),

                if (_role == 'donor') ...[
                  DropdownButtonFormField<String>(
                    initialValue: _bloodGroup,
                    decoration: const InputDecoration(labelText: 'Blood Group'),
                    items: _bloodGroups
                        .map((bg) => DropdownMenuItem(value: bg, child: Text(bg)))
                        .toList(),
                    onChanged: (v) {
                      if (v != null) setState(() => _bloodGroup = v);
                    },
                  ),
                  const SizedBox(height: 14),
                ] else ...[
                  TextFormField(
                    controller: _regNoCtrl,
                    decoration: InputDecoration(
                      labelText: _role == 'hospital'
                          ? 'Hospital Registration Number'
                          : 'Blood Centre License Number',
                    ),
                    validator: (v) =>
                        (v == null || v.trim().isEmpty) ? 'Required for institutions' : null,
                  ),
                  const SizedBox(height: 14),
                ],

                TextFormField(
                  controller: _emailCtrl,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(labelText: 'Email Address'),
                  validator: (v) =>
                      (v == null || !v.contains('@')) ? 'Valid email required' : null,
                ),
                const SizedBox(height: 14),

                TextFormField(
                  controller: _passwordCtrl,
                  obscureText: true,
                  decoration: const InputDecoration(labelText: 'Password (min 6 chars)'),
                  validator: (v) =>
                      (v == null || v.length < 6) ? 'Minimum 6 characters' : null,
                ),
                const SizedBox(height: 14),

                TextFormField(
                  controller: _phoneCtrl,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(labelText: 'Phone (10-digit Indian)'),
                  validator: (v) {
                    if (v == null || !RegExp(r'^[6-9]\d{9}$').hasMatch(v.trim())) {
                      return 'Enter a valid 10-digit Indian mobile number';
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 14),

                TextFormField(
                  controller: _locationCtrl,
                  decoration: const InputDecoration(labelText: 'City / Locality'),
                  validator: (v) =>
                      (v == null || v.trim().length < 2) ? 'Location is required' : null,
                ),
                const SizedBox(height: 28),

                if (authState.busy)
                  const Center(
                    child: JeevDharaLoader(message: 'Creating account...'),
                  )
                else
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: _submit,
                      child: const Text('REGISTER & CONTINUE'),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
