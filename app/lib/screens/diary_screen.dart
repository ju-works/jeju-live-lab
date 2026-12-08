import 'package:flutter/material.dart';

import '../config.dart';
import '../widgets/web_frame.dart';

class DiaryScreen extends StatelessWidget {
  const DiaryScreen({super.key});

  @override
  Widget build(BuildContext context) => SafeArea(
    child: WebFrame(
      key: const ValueKey('diary-webview'),
      url: '${Config.webUrl}/diary',
      hideSiteNavigation: true,
    ),
  );
}
