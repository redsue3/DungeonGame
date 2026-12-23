using UnityEngine;

// 출시 버전과 체험판(얼리엑세스) 범위를 한 곳에 모은다.
// 버전 숫자는 Player Settings의 Version(Application.version)을 그대로 쓴다.
public static class GameVersion
{
    // 타이틀 화면 로고 글자 (정식 게임 이름이 정해지면 여기만 바꾼다)
    public const string GameTitle    = "던전게임";
    public const string GameSubtitle = "황금 곳간의 문";

    // 얼리엑세스 0.1은 1층(보스까지)만 플레이할 수 있다. 정식판으로 갈 때 false로 바꾸면 3층까지 열린다.
    public const bool IsEarlyAccess    = true;
    public const int  EarlyAccessLayers = 1;
    public const int  FullGameLayers    = 3;

    // 이 계층의 보스를 잡으면 런이 끝난다 (체험판이면 체험판 끝 화면, 아니면 마왕 격파)
    public static int FinalLayer => IsEarlyAccess ? EarlyAccessLayers : FullGameLayers;

    public static string Label => IsEarlyAccess ? $"얼리엑세스 v{Application.version}" : $"v{Application.version}";
}
