믹사모 리깅 FBX -> 게임용 주민 3D (b/n3d_<키>.js + .webp)

python3 fbx_to_skn.py <키> <리깅_수정.fbx(With Skin)> <Idle.fbx> <Walking.fbx> <출력폴더>
 - 키: NPCDEF의 키 (astro2, ian ...)
 - 결과 n3d_<키>.js / n3d_<키>.webp 를 b/ 에 넣고, index.html 의 N3D 목록에 키 추가
 - 걷기가 In Place가 아니어도 엉덩이 이동을 빼서 제자리걸음으로 만듦
 - fbxio.py: FBX 바이너리 읽기/쓰기 (수정 후 다시 저장 가능)
 - verify_skn.py: 결과 파일을 파이썬으로 다시 풀어 자세 확인 그림 생성

rigfix.py (12/7): 믹사모 With Skin FBX 가중치 정리
python3 rigfix.py <믹사모_T자세.fbx> <리깅_수정.fbx>
 - 손가락 뼈 가중치 → 손 뼈로 합침 (손 뭉개짐 방지)
 - 머리 뼈 높이 위 + 목 높이 구간에서 목 바깥쪽(귀걸이·헤드셋·머리카락·귀)이면서 이미 머리/목이 주로 잡은 점 → 머리 100%
 - 목 안쪽 피부는 목→머리로 서서히 섞음. 팔·어깨가 주로 잡은 점은 건드리지 않음
 - fbxio.py, verify_skn.py, rz.py(간단 렌더러)를 /tmp/star/tools 에 두고 실행
