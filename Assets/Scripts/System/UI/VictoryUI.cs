using UnityEngine;
using UnityEngine.UI;
using TMPro;
using UnityEngine.SceneManagement;

public class VictoryUI : MonoBehaviour
{
    [SerializeField] private TextMeshProUGUI summaryText;
    [SerializeField] private Button          retryBtn;
    [SerializeField] private Button          titleBtn;

    void OnEnable()
    {
        retryBtn.onClick.AddListener(OnRetry);
        titleBtn.onClick.AddListener(OnTitle);

        var p = DungeonManager.Instance?.Player;
        if (p != null)
        {
            string headline = GameVersion.IsEarlyAccess
                ? "거대 슬라임 격파!\n얼리엑세스 체험은 여기까지입니다. 플레이해 주셔서 고맙습니다"
                : "마왕 격파!";
            summaryText.text = $"{headline}\n{p.characterName}  |  골드 {p.gold}  |  HP {p.currentHp}/{p.maxHp}";
        }
    }

    void OnDisable()
    {
        retryBtn.onClick.RemoveAllListeners();
        titleBtn.onClick.RemoveAllListeners();
    }

    private void OnRetry()
    {
        SaveSystem.Delete();
        SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex);
    }

    private void OnTitle()
    {
        SaveSystem.Delete();
        SceneManager.LoadScene(0);
    }
}
