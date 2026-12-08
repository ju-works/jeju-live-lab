import 'dart:async';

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
  String _statusFilter = '';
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
  static const _statuses = {
    'received': '접수',
    'reviewing': '검토 중',
    'planned': '반영 예정',
    'done': '반영 완료',
    'declined': '반영 어려움',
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
        status: _statusFilter,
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

  Future<void> _compose({Map<String, dynamic>? post}) async {
    final title = TextEditingController(text: post?['title'] as String? ?? '');
    final body = TextEditingController(text: post?['body'] as String? ?? '');
    var category = post?['category'] as String? ?? 'feature';
    var visibility = post?['visibility'] as String? ?? 'public';
    final result = await showDialog<bool>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, refresh) => AlertDialog(
          title: Text(post == null ? '새 제안·요청' : '게시글 수정'),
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
              child: Text(post == null ? '등록' : '저장'),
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
        if (post == null) {
          await _api.createBoardPost(
            title.text.trim(),
            body.text.trim(),
            category,
            visibility,
          );
        } else {
          await _api.updateBoardPost(
            post['id'] as String,
            title.text.trim(),
            body.text.trim(),
            category,
            visibility,
          );
        }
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
    final officialAnswer = TextEditingController();
    var detail = Map<String, dynamic>.from(post);
    List<dynamic> comments = [];
    String replyTo = '';
    try {
      comments = await _api.fetchBoardComments(post['id'] as String);
    } catch (error) {
      if (mounted) setState(() => _error = error.toString());
      comment.dispose();
      officialAnswer.dispose();
      return;
    }
    if (!mounted) {
      comment.dispose();
      officialAnswer.dispose();
      return;
    }
    final postId = detail['id'] as String;
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (context) => StatefulBuilder(
        builder: (context, refresh) {
          final isAdmin = _session?['role'] == 'admin';
          final isAuthor = detail['is_author'] == true;

          Future<void> reloadDetails() async {
            detail = await _api.getBoardPost(postId);
            comments = await _api.fetchBoardComments(postId);
            await _load();
            refresh(() {});
          }

          Future<void> adminAction(Future<void> Function() action) async {
            try {
              await action();
              await reloadDetails();
            } catch (error) {
              if (mounted) setState(() => _error = error.toString());
            }
          }

          return Padding(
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
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          detail['title'] as String,
                          style: const TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                      if (isAuthor)
                        PopupMenuButton<String>(
                          tooltip: '게시글 관리',
                          onSelected: (action) async {
                            if (action == 'edit') {
                              await _compose(post: detail);
                              await reloadDetails();
                            } else if (action == 'delete') {
                              final confirmed = await showDialog<bool>(
                                context: context,
                                builder: (context) => AlertDialog(
                                  title: const Text('게시글을 삭제할까요?'),
                                  content: const Text('삭제하면 되돌릴 수 없어요.'),
                                  actions: [
                                    TextButton(
                                      onPressed: () =>
                                          Navigator.pop(context, false),
                                      child: const Text('취소'),
                                    ),
                                    FilledButton(
                                      onPressed: () =>
                                          Navigator.pop(context, true),
                                      child: const Text('삭제'),
                                    ),
                                  ],
                                ),
                              );
                              if (confirmed != true) return;
                              try {
                                await _api.deleteBoardPost(postId);
                                await _load();
                                if (context.mounted) Navigator.pop(context);
                              } catch (error) {
                                if (mounted) {
                                  setState(() => _error = error.toString());
                                }
                              }
                            }
                          },
                          itemBuilder: (_) => const [
                            PopupMenuItem(value: 'edit', child: Text('수정')),
                            PopupMenuItem(value: 'delete', child: Text('삭제')),
                          ],
                        ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Expanded(
                    child: ListView(
                      children: [
                        Wrap(
                          spacing: 6,
                          children: [
                            Chip(
                              label: Text(
                                _categories[detail['category']] ?? '기타',
                              ),
                            ),
                            Chip(
                              label: Text(_statuses[detail['status']] ?? '접수'),
                            ),
                            if (detail['visibility'] == 'private')
                              const Chip(label: Text('비공개')),
                            if (detail['hidden'] == true)
                              const Chip(label: Text('숨김')),
                          ],
                        ),
                        Text(detail['body'] as String? ?? ''),
                        Text(
                          detail['author_name'] as String? ?? '작성자',
                          style: const TextStyle(
                            fontSize: 12,
                            color: Colors.black54,
                          ),
                        ),
                        if (isAdmin) ...[
                          const Divider(height: 24),
                          DropdownButtonFormField<String>(
                            initialValue:
                                detail['status'] as String? ?? 'received',
                            decoration: const InputDecoration(labelText: '상태'),
                            items: _statuses.entries
                                .map(
                                  (entry) => DropdownMenuItem(
                                    value: entry.key,
                                    child: Text(entry.value),
                                  ),
                                )
                                .toList(),
                            onChanged: (value) {
                              if (value == null) return;
                              unawaited(
                                adminAction(() async {
                                  detail = await _api.setBoardStatus(
                                    postId,
                                    value,
                                  );
                                }),
                              );
                            },
                          ),
                          Wrap(
                            spacing: 8,
                            children: [
                              OutlinedButton(
                                onPressed: () => adminAction(() async {
                                  detail = await _api.setBoardPostHidden(
                                    postId,
                                    detail['hidden'] != true,
                                  );
                                }),
                                child: Text(
                                  detail['hidden'] == true
                                      ? '게시글 복원'
                                      : '게시글 숨기기',
                                ),
                              ),
                              if (detail['author_id'] is String)
                                OutlinedButton(
                                  onPressed: () => adminAction(
                                    () => _api.restrictBoardUser(
                                      detail['author_id'] as String,
                                      true,
                                    ),
                                  ),
                                  child: const Text('작성 제한'),
                                ),
                            ],
                          ),
                          TextField(
                            controller: officialAnswer,
                            minLines: 2,
                            maxLines: 4,
                            decoration: const InputDecoration(
                              labelText: '운영팀 공식 답변',
                            ),
                          ),
                          Align(
                            alignment: Alignment.centerRight,
                            child: FilledButton(
                              onPressed: () async {
                                if (officialAnswer.text.trim().isEmpty) return;
                                await adminAction(() async {
                                  await _api.sendOfficialBoardAnswer(
                                    postId,
                                    officialAnswer.text.trim(),
                                  );
                                  officialAnswer.clear();
                                });
                              },
                              child: const Text('공식 답변 등록'),
                            ),
                          ),
                        ],
                        const Divider(height: 24),
                        for (final item in comments)
                          Padding(
                            padding: EdgeInsets.only(
                              left: (item['parent_id'] as String? ?? '').isEmpty
                                  ? 0
                                  : 20,
                            ),
                            child: Container(
                              margin: const EdgeInsets.only(bottom: 8),
                              padding: const EdgeInsets.all(12),
                              decoration: BoxDecoration(
                                color: item['official'] == true
                                    ? const Color(0xFFE9E9E9)
                                    : Colors.white,
                                borderRadius: BorderRadius.circular(16),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      if (item['official'] == true)
                                        const CircleAvatar(
                                          radius: 16,
                                          backgroundColor: Color(0xFFE9E9E9),
                                          child: Text(
                                            'J',
                                            style: TextStyle(
                                              color: Color(0xFF555555),
                                              fontWeight: FontWeight.w900,
                                            ),
                                          ),
                                        ),
                                      if (item['official'] == true)
                                        const SizedBox(width: 8),
                                      Expanded(
                                        child: Text(
                                          item['official'] == true
                                              ? '제주 라이브랩 운영팀'
                                              : item['author_name']
                                                        as String? ??
                                                    '작성자',
                                          style: TextStyle(
                                            color: item['official'] == true
                                                ? const Color(0xFF555555)
                                                : null,
                                            fontWeight: FontWeight.w800,
                                          ),
                                        ),
                                      ),
                                      if (isAdmin && item['official'] != true)
                                        TextButton(
                                          onPressed: () => adminAction(
                                            () async {
                                              await _api.setBoardCommentHidden(
                                                postId,
                                                item['id'] as String,
                                                item['hidden'] != true,
                                              );
                                            },
                                          ),
                                          child: Text(
                                            item['hidden'] == true
                                                ? '복원'
                                                : '숨기기',
                                          ),
                                        ),
                                    ],
                                  ),
                                  const SizedBox(height: 4),
                                  Text(item['body'] as String? ?? ''),
                                  if (item['official'] != true)
                                    TextButton(
                                      onPressed: () => refresh(
                                        () => replyTo = item['id'] as String,
                                      ),
                                      child: const Text('답글'),
                                    ),
                                ],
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
                              postId,
                              comment.text.trim(),
                              parentId: replyTo,
                            );
                            comments = await _api.fetchBoardComments(postId);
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
          );
        },
      ),
    );
    comment.dispose();
    officialAnswer.dispose();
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
      const PageHeader(
        title: '어른 인증',
        sub: '서버에서 확인된 어른만 게시판을 이용해요.',
        icon: Icons.verified_user_outlined,
      ),
      if (_error.isNotEmpty) _errorBox(),
      const Align(
        alignment: Alignment.centerRight,
        child: Text('시연용 PIN = 0000', style: TextStyle(fontSize: 12, color: Color(0xFF7D6456))),
      ),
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
          decoration: InputDecoration(labelText: _role == 'guardian' ? '학급 코드 (선택)' : '학급 코드'),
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
          decoration: const InputDecoration(labelText: '아이 별명 (선택)'),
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
      Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: DropdownButtonFormField<String>(
          initialValue: _statusFilter,
          decoration: const InputDecoration(labelText: '상태 필터'),
          items: [
            const DropdownMenuItem(value: '', child: Text('모든 상태')),
            ..._statuses.entries.map(
              (entry) =>
                  DropdownMenuItem(value: entry.key, child: Text(entry.value)),
            ),
          ],
          onChanged: (value) {
            setState(() => _statusFilter = value ?? '');
            _load();
          },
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
                        '${_categories[post['category']] ?? '기타'} · ${_statuses[post['status']] ?? '접수'} · ${post['author_name'] ?? ''}\n${post['body'] ?? ''}',
                        maxLines: 3,
                        overflow: TextOverflow.ellipsis,
                      ),
                      isThreeLine: true,
                      trailing: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text('${post['likes_count'] ?? 0}'),
                          IconButton(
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
                        ],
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
