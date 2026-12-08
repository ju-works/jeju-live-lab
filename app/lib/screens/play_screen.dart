import 'package:flutter/material.dart';

import '../config.dart';
import '../widgets/web_frame.dart';

class PlayScreen extends StatelessWidget {
  const PlayScreen({super.key});

  @override
  Widget build(BuildContext context) => SafeArea(
    child: WebFrame(
      key: const ValueKey('playground-webview'),
      url: '${Config.webUrl}/play',
      hideSiteNavigation: true,
    ),
  );
}
