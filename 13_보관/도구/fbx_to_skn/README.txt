믹사모 리깅 FBX -> 게임용 주민 3D (b/n3d_<키>.js + .webp)

python3 fbx_to_skn.py <키> <리깅_수정.fbx(With Skin)> <Idle.fbx> <Walking.fbx> <출력폴더>
 - 키: NPCDEF의 키 (astro2, ian ...)
 - 결과 n3d_<키>.js / n3d_<키>.webp 를 b/ 에 넣고, index.html 의 N3D 목록에 키 추가
 - 걷기가 In Place가 아니어도 엉덩이 이동을 빼서 제자리걸음으로 만듦
 - fbxio.py: FBX 바이너리 읽기/쓰기 (수정 후 다시 저장 가능)
 - verify_skn.py: 결과 파일을 파이썬으로 다시 풀어 자세 확인 그림 생성
