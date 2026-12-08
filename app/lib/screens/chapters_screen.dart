import 'package:flutter/material.dart';

import '../config.dart';
import '../widgets/web_frame.dart';

class ChaptersScreen extends StatelessWidget {
  const ChaptersScreen({super.key});

  @override
  Widget build(BuildContext context) => SafeArea(
    child: WebFrame(
      key: const ValueKey('catalog-webview'),
      url: '${Config.webUrl}/jeju',
      hideSiteNavigation: true,
    ),
  );
}
