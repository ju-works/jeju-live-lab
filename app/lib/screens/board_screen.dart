import 'package:flutter/material.dart';

import '../api/api_client.dart';
import '../widgets/common.dart';

class BoardScreen extends StatefulWidget {
  const BoardScreen({super.key});

  @override
  State<BoardScreen> createState() => _BoardScreenState();
}

class _BoardScreenState extends State<BoardScreen> {
  final _api = ApiClient();
  final _code = TextEditingController();
  final _key = TextEditingController();
  final _nickname = TextEditingController();
  final _invite = TextEditingController();
  final _secret = TextEditingController();
  final _search = TextEditingController();
  String _role = 'teacher';
  String _category = '';
  String _cursor = '';
  Map<String, dynamic>? _session;
  List<Map<String, dynamic>> _posts = [];
  bool _busy = false;
  String _error = '';

  static const _categories = {
    'feature': '기능 제안',
    'bug': '오류 신고',
    'content': '콘텐츠 요청',
    'other': '기타',
  };

  @override
  void initState() {
    super.initState();
    _restore();
  }

  @override
  void dispose() {
    _code.dispose();
    _key.dispose();
    _nickname.dispose();
    _invite.dispose();
    _secret.dispose();
    _search.dispose();
    super.dispose();
  }

  Future<void> _restore() async {
    try {
      final session = await _api.getAdultSession();
      if (!mounted) return;
      setState(() => _session = session);
      await _load();
    } on ApiException catch (error) {
      if (error.statusCode != 401 && mounted) {
        setState(() => _error = error.message);
      }
    }
  }

  Future<void> _login() async {
    setState(() {
      _busy = true;
      _error = '';
    });
    try {
      if (_role == 'teacher') {
        await _api.loginTeacher(_code.text.trim(), _key.text);
      } else if (_role == 'guardian') {
        await _api.loginGuardian(
          _code.text.trim(),
          _nickname.text.trim(),
          _invite.text,
        );
      } else {
        await _api.loginAdmin(_secret.text);
      }
      final session = await _api.getAdultSession();
      if (!mounted) return;
      setState(() => _session = session);
      await _load();
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _load({bool append = false}) async {
    setState(() {
      _busy = true;
      _error = '';
    });
    try {
      final page = await _api.fetchBoardPosts(
        query: _search.text.trim(),
        category: _category,
        cursor: append ? _cursor : '',
      );
      final items = (page['items'] as List<dynamic>)
          .cast<Map<String, dynamic>>();
      if (!mounted) return;
      setState(() {
        _posts = append ? [..._posts, ...items] : items;
        _cursor = page['next_cursor'] as String? ?? '';
      });
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _logout() async {
    try {
      await _api.logoutAdult();
      if (mounted) {
        setState(() {
          _session = null;
          _posts = [];
          _cursor = '';
        });
      }
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
    }
  }

  Future<void> _compose() async {
    final title = TextEditingController();
    final body = TextEditingController();
    var category = 'feature';
    var visibility = 'public';
    final result = await showDialog<bool>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, refresh) => AlertDialog(
          title: const Text('새 제안·요청'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: title,
                  decoration: const InputDecoration(labelText: '제목'),
                ),
                TextField(
                  controller: body,
                  minLines: 3,
                  maxLines: 6,
                  decoration: const InputDecoration(labelText: '내용'),
                ),
                DropdownButton<String>(
                  value: category,
                  isExpanded: true,
                  items: _categories.entries
                      .map(
                        (e) => DropdownMenuItem(
                          value: e.key,
                          child: Text(e.value),
                        ),
                      )
                      .toList(),
                  onChanged: (v) => refresh(() => category = v ?? category),
                ),
                DropdownButton<String>(
                  value: visibility,
                  isExpanded: true,
                  items: const [
                    DropdownMenuItem(value: 'public', child: Text('공개')),
                    DropdownMenuItem(value: 'private', child: Text('비공개')),
                  ],
                  onChanged: (v) => refresh(() => visibility = v ?? visibility),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('취소'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('등록'),
            ),
          ],
        ),
      ),
    );
    if (result == true &&
        title.text.trim().isNotEmpty &&
        body.text.trim().isNotEmpty) {
      setState(() => _busy = true);
      try {
        await _api.createBoardPost(
          title.text.trim(),
          body.text.trim(),
          category,
          visibility,
        );
        await _load();
      } catch (error) {
        if (mounted) setState(() => _error = error.toString());
      } finally {
        if (mounted) setState(() => _busy = false);
      }
    }
    title.dispose();
    body.dispose();
  }

  Future<void> _open(Map<String, dynamic> post) async {
    final comment = TextEditingController();
    List<dynamic> comments = [];
    String replyTo = '';
    try {
      comments = await _api.fetchBoardComments(post['id'] as String);
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
      comment.dispose();
      return;
    }
    if (!mounted) {
      comment.dispose();
      return;
    }
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (context) => StatefulBuilder(
        builder: (context, refresh) => Padding(
          padding: EdgeInsets.fromLTRB(
            18,
            18,
            18,
            MediaQuery.viewInsetsOf(context).bottom + 18,
          ),
          child: SizedBox(
            height: MediaQuery.sizeOf(context).height * .75,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  post['title'] as String,
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 8),
                Expanded(
                  child: ListView(
                    children: [
                      Text(post['body'] as String),
                      const Divider(height: 24),
                      for (final item in comments)
                        Padding(
                          padding: EdgeInsets.only(
                            left: (item['parent_id'] as String? ?? '').isEmpty
                                ? 0
                                : 20,
                          ),
                          child: Card(
                            child: ListTile(
                              dense: true,
                              title: Text(
                                item['author_name'] as String? ?? '작성자',
                              ),
                              subtitle: Text(item['body'] as String? ?? ''),
                              trailing: TextButton(
                                onPressed: () => refresh(
                                  () => replyTo = item['id'] as String,
                                ),
                                child: const Text('답글'),
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
                if (replyTo.isNotEmpty)
                  ListTile(
                    dense: true,
                    title: const Text('댓글에 답글을 씁니다.'),
                    trailing: TextButton(
                      onPressed: () => refresh(() => replyTo = ''),
                      child: const Text('취소'),
                    ),
                  ),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: comment,
                        decoration: const InputDecoration(hintText: '댓글 쓰기'),
                      ),
                    ),
                    IconButton(
                      onPressed: () async {
                        if (comment.text.trim().isEmpty) return;
                        try {
                          await _api.addBoardComment(
                            post['id'] as String,
                            comment.text.trim(),
                            parentId: replyTo,
                          );
                          comments = await _api.fetchBoardComments(
                            post['id'] as String,
                          );
                          comment.clear();
                          refresh(() => replyTo = '');
                        } catch (error) {
                          if (mounted) {
                            setState(() => _error = error.toString());
                          }
                        }
                      },
                      icon: const Icon(Icons.send),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
    comment.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('제안·요청 게시판')),
      body: SafeArea(child: _session == null ? _loginForm() : _board()),
    );
  }

  Widget _loginForm() => ListView(
    padding: const EdgeInsets.all(18),
    children: [
      const PageHeader(title: '어른 인증', sub: '서버에서 확인된 어른만 게시판을 이용해요.'),
      if (_error.isNotEmpty) _errorBox(),
      DropdownButtonFormField<String>(
        initialValue: _role,
        decoration: const InputDecoration(labelText: '역할'),
        items: const [
          DropdownMenuItem(value: 'teacher', child: Text('선생님')),
          DropdownMenuItem(value: 'guardian', child: Text('보호자')),
          DropdownMenuItem(value: 'admin', child: Text('관리자')),
        ],
        onChanged: (value) => setState(() => _role = value ?? 'teacher'),
      ),
      if (_role != 'admin')
        TextField(
          controller: _code,
          decoration: const InputDecoration(labelText: '학급 코드'),
        ),
      if (_role == 'teacher')
        TextField(
          controller: _key,
          obscureText: true,
          decoration: const InputDecoration(labelText: '선생님 열쇠'),
        ),
      if (_role == 'guardian') ...[
        TextField(
          controller: _nickname,
          decoration: const InputDecoration(labelText: '아이 별명'),
        ),
        TextField(
          controller: _invite,
          obscureText: true,
          decoration: const InputDecoration(labelText: '보호자 초대 코드'),
        ),
      ],
      if (_role == 'admin')
        TextField(
          controller: _secret,
          obscureText: true,
          decoration: const InputDecoration(labelText: '관리자 인증'),
        ),
      const SizedBox(height: 16),
      FilledButton(
        onPressed: _busy ? null : _login,
        child: Text(_busy ? '확인 중…' : '서버에서 확인하고 입장'),
      ),
    ],
  );

  Widget _board() => Column(
    children: [
      if (_error.isNotEmpty) _errorBox(),
      Padding(
        padding: const EdgeInsets.all(12),
        child: Row(
          children: [
            Expanded(
              child: TextField(
                controller: _search,
                onSubmitted: (_) => _load(),
                decoration: const InputDecoration(
                  hintText: '게시글 검색',
                  prefixIcon: Icon(Icons.search),
                ),
              ),
            ),
            PopupMenuButton<String>(
              initialValue: _category,
              onSelected: (value) {
                setState(() => _category = value);
                _load();
              },
              itemBuilder: (_) => [
                const PopupMenuItem(value: '', child: Text('모든 분류')),
                ..._categories.entries.map(
                  (e) => PopupMenuItem(value: e.key, child: Text(e.value)),
                ),
              ],
              child: const Icon(Icons.filter_list),
            ),
            IconButton(
              onPressed: _logout,
              icon: const Icon(Icons.logout),
              tooltip: '로그아웃',
            ),
          ],
        ),
      ),
      Align(
        alignment: Alignment.centerRight,
        child: TextButton.icon(
          onPressed: _busy ? null : _compose,
          icon: const Icon(Icons.add),
          label: const Text('새 글'),
        ),
      ),
      Expanded(
        child: _posts.isEmpty && !_busy
            ? const Center(child: Text('아직 게시글이 없어요.'))
            : ListView.builder(
                itemCount: _posts.length + (_cursor.isNotEmpty ? 1 : 0),
                itemBuilder: (context, index) {
                  if (index == _posts.length) {
                    return Center(
                      child: TextButton(
                        onPressed: _busy ? null : () => _load(append: true),
                        child: const Text('더 보기'),
                      ),
                    );
                  }
                  final post = _posts[index];
                  final liked = post['liked_by_me'] as bool? ?? false;
                  return Card(
                    child: ListTile(
                      title: Text(post['title'] as String? ?? ''),
                      subtitle: Text(
                        '${_categories[post['category']] ?? '기타'} · ${post['author_name'] ?? ''}\n${post['body'] ?? ''}',
                        maxLines: 3,
                        overflow: TextOverflow.ellipsis,
                      ),
                      isThreeLine: true,
                      trailing: IconButton(
                        icon: Icon(
                          liked ? Icons.favorite : Icons.favorite_border,
                        ),
                        tooltip: liked ? '좋아요 취소' : '좋아요',
                        onPressed: () async {
                          try {
                            await _api.setBoardLike(
                              post['id'] as String,
                              !liked,
                            );
                            await _load();
                          } catch (error) {
                            if (mounted) {
                              setState(() => _error = error.toString());
                            }
                          }
                        },
                      ),
                      onTap: () => _open(post),
                    ),
                  );
                },
              ),
      ),
      if (_busy) const LinearProgressIndicator(),
    ],
  );

  Widget _errorBox() => Padding(
    padding: const EdgeInsets.all(12),
    child: Material(
      color: Colors.red.shade50,
      borderRadius: BorderRadius.circular(14),
      child: ListTile(
        title: Text(_error, style: TextStyle(color: Colors.red.shade900)),
        trailing: IconButton(
          onPressed: () => _session == null ? _restore() : _load(),
          icon: const Icon(Icons.refresh),
        ),
      ),
    ),
  );
}
