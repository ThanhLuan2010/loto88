import {
  BarChart2,
  Edit3,
  Headphones,
  Home,
  MessageCircle,
  RefreshCw,
  TrendingUp,
  User,
  Calendar,
  Award
} from 'lucide-react-native';
import React, { useState, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Linking,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Animated
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { WebView } from 'react-native-webview';
import { COLORS } from './src/constants/theme';
import { database, ref, onValue } from './src/config/firebase';
import { submitToGoogleSheets, getFromGoogleSheets } from './src/utils/googleSheets';

const { width } = Dimensions.get('window');

// --- Types ---
type Region = 'NORTH' | 'CENTRAL' | 'SOUTH';
type Tab = 'RESULTS' | 'DB_NAM' | 'G1_NAM' | 'LO' | 'CHAT' | 'SO_GHI' | 'ACCOUNT';

// --- Mock Data / Config ---
const GOOGLE_SHEET_URL = 'https://script.google.com/macros/s/AKfycbynoK6d_sPMtd4BGcgdg9mEELfIK057A1qVUNgRvo1BVhj_M6mVhLmr_VCe-Ou6ZXLA_A/exec';

const App = () => {
  const insets = useSafeAreaInsets();
  const [activeRegion, setActiveRegion] = useState<Region>('NORTH');
  const [activeTab, setActiveTab] = useState<Tab>('RESULTS');
  const [loading, setLoading] = useState(false);
  const [lotteryData, setLotteryData] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [firebaseData, setFirebaseData] = useState<any>(null);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedProvinceIdx, setSelectedProvinceIdx] = useState<number>(0);

  useEffect(() => {
    // Lắng nghe dữ liệu thời gian thực từ Firebase Realtime Database
    const dbRef = ref(database, '/');
    const unsubscribe = onValue(dbRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setFirebaseData(data);
      }
    }, (error) => {
      console.log('Firebase connection error:', error);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (activeTab === 'RESULTS') {
      fetchLotteryResults();
    }
  }, [activeRegion, activeTab, selectedDate, firebaseData]);

  const fetchLotteryResults = async () => {
    setLoading(true);
    try {
      const regionMap = { NORTH: 'MB', CENTRAL: 'MT', SOUTH: 'MN' };
      const formattedDate = selectedDate.toISOString().split('T')[0]; // YYYY-MM-DD

      // Try to find custom result from Firebase first
      if (firebaseData && firebaseData.results && firebaseData.results[formattedDate] && firebaseData.results[formattedDate][activeRegion]) {
        const match = firebaseData.results[formattedDate][activeRegion];
        const provinceNamesStr = match.provinces
          ? match.provinces.split(',').join(' - ')
          : (activeRegion === 'NORTH' ? 'Miền Bắc' : activeRegion === 'CENTRAL' ? 'Miền Trung' : 'Miền Nam');

        const parsed = {
          province: provinceNamesStr,
          date: selectedDate.toLocaleDateString('vi-VN'),
          videoUrls: match.videoUrls ? match.videoUrls.split(',') : [],
          results: {
            db: match.db ? match.db.split(',') : ['-----'],
            g1: match.g1 ? match.g1.split(',') : ['-----'],
            g2: match.g2 ? match.g2.split(',') : [],
            g3: match.g3 ? match.g3.split(',') : [],
            g4: match.g4 ? match.g4.split(',') : [],
            g5: match.g5 ? match.g5.split(',') : [],
            g6: match.g6 ? match.g6.split(',') : [],
            g7: match.g7 ? match.g7.split(',') : [],
            g8: match.g8 ? match.g8.split(',') : [],
          }
        };
        setLotteryData(parsed);
        setLoading(false);
        return;
      }

      const response = await fetch(`https://api.vuxs.vn/api/v1/lottery/results-by-region?region=${regionMap[activeRegion]}&date=${formattedDate}`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const json = await response.json() as any;
      if (json && json.data) {
        setLotteryData(json.data);
      } else {
        throw new Error('Invalid data format');
      }
    } catch (e) {
      console.log('Fetch error, using mock data:', e);
      // Mock data fallback to ensure UI works
      const mockData = generateMockData(activeRegion, selectedDate);
      setLotteryData(mockData);
    } finally {
      setLoading(false);
    }
  };

  const generateMockData = (region: Region, dateObj: Date) => {
    const isNorth = region === 'NORTH';
    const date = dateObj.toLocaleDateString('vi-VN');
    const province = isNorth ? 'Miền Bắc' : region === 'CENTRAL' ? 'Miền Trung' : 'Miền Nam';

    const genVal = (len: number) => {
      const single = () => Math.floor(Math.random() * Math.pow(10, len)).toString().padStart(len, '0');
      if (isNorth) return single();
      return [single(), single(), single()].join(',');
    };

    return {
      province,
      date,
      results: {
        db: [genVal(isNorth ? 5 : 6)],
        g1: [genVal(5)],
        g2: Array(isNorth ? 2 : 1).fill(0).map(() => genVal(5)),
        g3: Array(isNorth ? 6 : 2).fill(0).map(() => genVal(5)),
        g4: Array(isNorth ? 4 : 7).fill(0).map(() => genVal(isNorth ? 4 : 5)),
        g5: Array(isNorth ? 6 : 1).fill(0).map(() => genVal(4)),
        g6: Array(3).fill(0).map(() => genVal(isNorth ? 3 : 4)),
        g7: Array(isNorth ? 4 : 1).fill(0).map(() => genVal(isNorth ? 2 : 3)),
        g8: isNorth ? [] : [genVal(2)]
      }
    };
  };

  // Form States
  const [betData, setBetData] = useState({ number: '', type_bet: 'Dự đoán Miền Bắc', telegram: '' });
  const [userData, setUserData] = useState({ username: '', phone: '', email: '' });
  const [activeMinigame, setActiveMinigame] = useState<'DU_DOAN' | 'MA_NAP' | 'VONG_QUAY'>('DU_DOAN');
  const [maNapData, setMaNapData] = useState({ telegram: '', code: '', guess: '' });
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);

  // --- Submission Logic ---
  const handleBetSubmit = async () => {
    if (!betData.telegram || !betData.number || !betData.type_bet) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ Nick Telegram, Số dự đoán và Loại hình');
      return;
    }
    setLoading(true);
    try {
      await submitToGoogleSheets(GOOGLE_SHEET_URL, {
        type: 'GHI_SO',
        telegram: betData.telegram,
        number: betData.number,
        type_bet: betData.type_bet,
        amount: '--',
        total: '-',
        timestamp: new Date().toISOString()
      });
      Alert.alert('Thành công', `Đã gửi số dự đoán ${betData.number} (${betData.type_bet}) cho tài khoản ${betData.telegram} thành công!`);
      setBetData({ ...betData, number: '' });
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể kết nối với server. Vui lòng kiểm tra lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleMaNapSubmit = async () => {
    if (!maNapData.telegram || !maNapData.code) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ Nick Telegram và Mã nạp tiền');
      return;
    }
    setLoading(true);
    try {
      await submitToGoogleSheets(GOOGLE_SHEET_URL, {
        type: 'GHI_SO',
        telegram: maNapData.telegram,
        number: '--',
        type_bet: 'Khớp đề MB',
        amount: maNapData.code,
        total: '-',
        timestamp: new Date().toISOString()
      });
      Alert.alert('Thành công', `Đã gửi mã nạp tiền ${maNapData.code} thành công!`);
      setMaNapData({ ...maNapData, code: '' });
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể kết nối với server.');
    } finally {
      setLoading(false);
    }
  };


  const handleRegister = async () => {
    if (!userData.username || !userData.phone) {
      Alert.alert('Lỗi', 'Vui lòng nhập tên và số điện thoại');
      return;
    }
    setLoading(true);
    try {
      await submitToGoogleSheets(GOOGLE_SHEET_URL, {
        type: 'DANG_KY',
        ...userData,
        timestamp: new Date().toISOString()
      });
      Alert.alert('Thành công', 'Đăng ký thành viên thành công! Thông tin đã được lưu.');
    } catch (e) {
      Alert.alert('Lỗi', 'Gửi thông tin thất bại. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  };

  // --- Header ---
  const renderHeader = () => (
    <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
      <View style={styles.headerTop}>
        <Text style={styles.headerTitle}>XỔ SỐ LIVE</Text>
      </View>
      <View style={styles.regionContainer}>
        {(['NORTH', 'CENTRAL', 'SOUTH'] as Region[]).map((region) => (
          <TouchableOpacity
            key={region}
            style={[
              styles.regionButton,
              activeRegion === region && styles.activeRegionButton,
            ]}
            onPress={() => {
              setActiveRegion(region);
              setSelectedProvinceIdx(0);
            }}
          >
            <Text
              style={[
                styles.regionText,
                activeRegion === region && styles.activeRegionText,
              ]}
            >
              {region === 'NORTH' ? 'MIỀN BẮC' : region === 'CENTRAL' ? 'MIỀN TRUNG' : 'MIỀN NAM'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  // --- Screens ---
  const renderLotteryResults = () => {
    if (loading && !lotteryData) {
      return <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 50 }} />;
    }

    const prizes = lotteryData?.results || {};
    const province = lotteryData?.province || (activeRegion === 'NORTH' ? 'Miền Bắc' : activeRegion === 'CENTRAL' ? 'Miền Trung' : 'Miền Nam');
    const dateStr = lotteryData?.date || selectedDate.toLocaleDateString('vi-VN');
    const videoUrls = lotteryData?.videoUrls || [];
    const currentVideoUrl = videoUrls[selectedProvinceIdx] || '';

    // Parse the list of active provinces
    const provinceList = activeRegion === 'NORTH'
      ? ['Miền Bắc']
      : province.split(' - ');

    const getPrizeValues = (key: string) => {
      const isNorth = activeRegion === 'NORTH';

      // If we have actual loaded results for this key, use them
      if (prizes[key] && prizes[key].length > 0 && prizes[key][0] !== '') {
        return prizes[key];
      }

      // Otherwise, return correct dashes depending on Region and Prize Key
      switch (key) {
        case 'db':
          return [isNorth ? '-----' : '------'];
        case 'g1':
          return ['-----'];
        case 'g2':
          return Array(isNorth ? 2 : 1).fill('-----');
        case 'g3':
          return Array(isNorth ? 6 : 2).fill('-----');
        case 'g4':
          return Array(isNorth ? 4 : 7).fill(isNorth ? '----' : '-----');
        case 'g5':
          return Array(isNorth ? 6 : 1).fill('----');
        case 'g6':
          return Array(3).fill(isNorth ? '---' : '----');
        case 'g7':
          return Array(isNorth ? 4 : 1).fill(isNorth ? '--' : '---');
        case 'g8':
          return isNorth ? [] : ['--'];
        default:
          return ['-----'];
      }
    };

    // Helper to get prize values matching the selected province index
    const getProvincePrizeValues = (key: string) => {
      const isNorth = activeRegion === 'NORTH';
      if (isNorth) {
        return getPrizeValues(key);
      }

      const rawValues = getPrizeValues(key);
      const numProvinces = provinceList.length || 3;

      const expectedDraws =
        key === 'db' ? 1 :
          key === 'g1' ? 1 :
            key === 'g2' ? 1 :
              key === 'g3' ? 2 :
                key === 'g4' ? 7 :
                  key === 'g5' ? 1 :
                    key === 'g6' ? 3 :
                      key === 'g7' ? 1 :
                        key === 'g8' ? 1 : 1;

      return Array.from({ length: expectedDraws }, (_, drawIdx) => {
        const flatIdx = drawIdx * numProvinces + selectedProvinceIdx;
        return rawValues[flatIdx] || '-----';
      });
    };

    const onDateChange = (event: any, date?: Date) => {
      setShowDatePicker(false);
      if (date) {
        setSelectedDate(date);
      }
    };

    const renderPrizeRow = (label: string, values: string[], isSpecial = false) => (
      <View style={[styles.prizeRow, isSpecial && styles.specialPrizeRow]}>
        <View style={styles.prizeLabelContainer}>
          <Text style={[styles.prizeLabel, isSpecial && styles.specialPrizeLabel]}>{label}</Text>
        </View>
        <View style={styles.prizeValuesContainer}>
          {values.map((v, i) => (
            v.includes('-') ? (
              <ActivityIndicator key={i} size="small" color={isSpecial ? COLORS.primary : "#999"} style={{ marginHorizontal: 8, marginVertical: 4 }} />
            ) : (
              <Text key={i} style={[styles.prizeValue, isSpecial && styles.specialPrizeValue]}>{v}</Text>
            )
          ))}
        </View>
      </View>
    );

    return (
      <View style={{ flex: 1, backgroundColor: '#f8f9fa' }}>
        <View style={styles.resultsHeaderRow}>
          <TouchableOpacity
            style={styles.resultsInfo}
            onPress={() => setShowDatePicker(true)}
          >
            <Calendar size={16} color={COLORS.primary} />
            <Text style={styles.resultsInfoText}>{province} - {dateStr}</Text>
            <Text style={{ fontSize: 10, color: COLORS.primary, marginLeft: 5 }}>(Đổi ngày)</Text>
          </TouchableOpacity>
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display="default"
            onChange={onDateChange}
            maximumDate={new Date()}
          />
        )}

        {/* Province Selection Tabs (Central and Southern only) */}
        {activeRegion !== 'NORTH' && provinceList.length > 1 && (
          <View style={styles.provinceTabsContainer}>
            {provinceList.map((pName: string, idx: number) => (
              <TouchableOpacity
                key={idx}
                style={[
                  styles.provinceTabButton,
                  selectedProvinceIdx === idx && styles.activeProvinceTabButton
                ]}
                onPress={() => setSelectedProvinceIdx(idx)}
              >
                <Text style={[
                  styles.provinceTabButtonText,
                  selectedProvinceIdx === idx && styles.activeProvinceTabButtonText
                ]}>
                  {pName}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <ScrollView style={{ flex: 1 }}>
          <View style={styles.tableContainer}>
            {renderPrizeRow('Đặc biệt', getProvincePrizeValues('db'), true)}
            {renderPrizeRow('Giải nhất', getProvincePrizeValues('g1'))}
            {renderPrizeRow('Giải nhì', getProvincePrizeValues('g2'))}
            {renderPrizeRow('Giải ba', getProvincePrizeValues('g3'))}
            {renderPrizeRow('Giải tư', getProvincePrizeValues('g4'))}
            {renderPrizeRow('Giải năm', getProvincePrizeValues('g5'))}
            {renderPrizeRow('Giải sáu', getProvincePrizeValues('g6'))}
            {renderPrizeRow('Giải bảy', getProvincePrizeValues('g7'))}
            {activeRegion !== 'NORTH' && renderPrizeRow('Giải tám', getProvincePrizeValues('g8'))}
          </View>
          {!!currentVideoUrl && (
            <View style={{ height: 220, width: '100%', paddingHorizontal: 15, marginVertical: 15 }}>
              <WebView
                source={currentVideoUrl.trim().startsWith('<iframe') 
                  ? { html: `<meta name="viewport" content="width=device-width, initial-scale=1.0"><style>body{margin:0;padding:0;background-color:#f8f9fa;display:flex;justify-content:center;align-items:center;}iframe{width:100%;height:100%;border:none;border-radius:10px;}</style>${currentVideoUrl}` } 
                  : { uri: currentVideoUrl }}
                style={{ flex: 1, backgroundColor: 'transparent', borderRadius: 10, overflow: 'hidden' }}
                allowsInlineMediaPlayback={true}
                javaScriptEnabled={true}
                domStorageEnabled={true}
              />
            </View>
          )}
          {loading && <ActivityIndicator size="small" color={COLORS.primary} style={{ marginVertical: 10 }} />}
        </ScrollView>
      </View>
    );
  };

  const renderDBNam = () => {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    const days = Array.from({ length: 31 }, (_, i) => i + 1);
    const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i);

    // Custom Firebase data or fallback mock data for the special table (6 digits)
    const getSpecialFull = (d: number, m: number) => {
      const formattedMonth = m.toString().padStart(2, '0');
      const formattedDay = d.toString().padStart(2, '0');
      const dateStr = `${selectedYear}-${formattedMonth}-${formattedDay}`;

      if (firebaseData && firebaseData.db_nam && firebaseData.db_nam[dateStr]) {
        const num = firebaseData.db_nam[dateStr].toString().padStart(6, '0');
        return {
          prefix: num.substring(0, 4),
          suffix: num.substring(4)
        };
      }

      const prefix = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
      const suffix = Math.floor(Math.random() * 100).toString().padStart(2, '0');
      return { prefix, suffix };
    };

    return (
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        <View style={styles.screenHeader}>
          <TrendingUp size={24} color={COLORS.primary} />
          <Text style={styles.screenTitle}>BẢNG ĐẶC BIỆT NĂM {selectedYear}</Text>
        </View>

        <View style={styles.yearPickerContainer}>
          <Text style={styles.yearPickerLabel}>Chọn năm:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {years.map(y => (
              <TouchableOpacity
                key={y}
                style={[styles.yearItem, selectedYear === y && styles.activeYearItem]}
                onPress={() => setSelectedYear(y)}
              >
                <Text style={[styles.yearItemText, selectedYear === y && styles.activeYearItemText]}>{y}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <ScrollView horizontal style={{ flex: 1 }}>
          <View>
            <View style={styles.tableHeaderRow}>
              <View style={[styles.cell, styles.headerCell, { width: 45 }]}>
                <Text style={styles.headerCellText}>Ngày</Text>
              </View>
              {months.map(m => (
                <View key={m} style={[styles.cell, styles.headerCell, { width: 75 }]}>
                  <Text style={styles.headerCellText}>T{m}</Text>
                </View>
              ))}
            </View>
            <ScrollView>
              {days.map(d => (
                <View key={d} style={styles.tableRow}>
                  <View style={[styles.cell, { width: 45, backgroundColor: '#f9f9f9' }]}>
                    <Text style={{ fontWeight: 'bold', fontSize: 12, color: '#666' }}>{d}</Text>
                  </View>
                  {months.map(m => {
                    const { prefix, suffix } = getSpecialFull(d, m);
                    return (
                      <View key={m} style={[styles.cell, { width: 75 }]}>
                        <Text style={styles.cellTextSmall}>
                          <Text style={{ color: '#888' }}>{prefix}</Text>
                          <Text style={{ color: COLORS.primary, fontWeight: 'bold' }}>{suffix}</Text>
                        </Text>
                      </View>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          </View>
        </ScrollView>
      </View>
    );
  };

  const renderG1Nam = () => {
    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    const days = Array.from({ length: 31 }, (_, i) => i + 1);
    const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i);

    // Custom Firebase data or fallback mock data for the first table (5 digits)
    const getG1Full = (d: number, m: number) => {
      const formattedMonth = m.toString().padStart(2, '0');
      const formattedDay = d.toString().padStart(2, '0');
      const dateStr = `${selectedYear}-${formattedMonth}-${formattedDay}`;

      if (firebaseData && firebaseData.g1_nam && firebaseData.g1_nam[dateStr]) {
        const num = firebaseData.g1_nam[dateStr].toString().padStart(5, '0');
        return {
          prefix: num.substring(0, 3),
          suffix: num.substring(3)
        };
      }

      const prefix = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
      const suffix = Math.floor(Math.random() * 10).toString().padStart(2, '0');
      return { prefix, suffix };
    };

    return (
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        <View style={styles.screenHeader}>
          <Award size={24} color={COLORS.primary} />
          <Text style={styles.screenTitle}>BẢNG GIẢI NHẤT NĂM {selectedYear}</Text>
        </View>

        <View style={styles.yearPickerContainer}>
          <Text style={styles.yearPickerLabel}>Chọn năm:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {years.map(y => (
              <TouchableOpacity
                key={y}
                style={[styles.yearItem, selectedYear === y && styles.activeYearItem]}
                onPress={() => setSelectedYear(y)}
              >
                <Text style={[styles.yearItemText, selectedYear === y && styles.activeYearItemText]}>{y}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <ScrollView horizontal style={{ flex: 1 }}>
          <View>
            <View style={styles.tableHeaderRow}>
              <View style={[styles.cell, styles.headerCell, { width: 45 }]}>
                <Text style={styles.headerCellText}>Ngày</Text>
              </View>
              {months.map(m => (
                <View key={m} style={[styles.cell, styles.headerCell, { width: 65 }]}>
                  <Text style={styles.headerCellText}>T{m}</Text>
                </View>
              ))}
            </View>
            <ScrollView>
              {days.map(d => (
                <View key={d} style={styles.tableRow}>
                  <View style={[styles.cell, { width: 45, backgroundColor: '#f9f9f9' }]}>
                    <Text style={{ fontWeight: 'bold', fontSize: 12, color: '#666' }}>{d}</Text>
                  </View>
                  {months.map(m => {
                    const { prefix, suffix } = getG1Full(d, m);
                    return (
                      <View key={m} style={[styles.cell, { width: 65 }]}>
                        <Text style={styles.cellTextSmall}>
                          <Text style={{ color: '#888' }}>{prefix}</Text>
                          <Text style={{ color: COLORS.primary, fontWeight: 'bold' }}>{suffix}</Text>
                        </Text>
                      </View>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          </View>
        </ScrollView>
      </View>
    );
  };

  const renderLo = () => {
    const data = Array.from({ length: 100 }, (_, i) => {
      const numStr = i.toString().padStart(2, '0');

      if (firebaseData && firebaseData.lo_to && firebaseData.lo_to[numStr]) {
        const match = firebaseData.lo_to[numStr];
        return {
          num: numStr,
          count: parseInt(match.count) || 0,
          lastSeen: parseInt(match.lastSeen) || 0
        };
      }

      return {
        num: numStr,
        count: Math.floor(Math.random() * 15) + 5,
        lastSeen: Math.floor(Math.random() * 10)
      };
    }).sort((a, b) => b.count - a.count);

    return (
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        <View style={styles.screenHeader}>
          <BarChart2 size={24} color={COLORS.primary} />
          <Text style={styles.screenTitle}>TẦN SUẤT LÔ TÔ (30 NGÀY)</Text>
        </View>
        <View style={[styles.tableHeaderRow, { borderBottomWidth: 1 }]}>
          <Text style={[styles.headerCellText, { flex: 1, textAlign: 'center', color: '#666' }]}>SỐ</Text>
          <Text style={[styles.headerCellText, { flex: 2, textAlign: 'center', color: '#666' }]}>SỐ LẦN VỀ</Text>
          <Text style={[styles.headerCellText, { flex: 2, textAlign: 'center', color: '#666' }]}>NGÀY CHƯA VỀ</Text>
        </View>
        <ScrollView style={{ flex: 1 }}>
          {data.map((item, idx) => (
            <View key={item.num} style={[styles.tableRow, idx % 2 === 0 && { backgroundColor: '#fcfcfc' }]}>
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 }}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: COLORS.primary }}>{item.num}</Text>
              </View>
              <View style={{ flex: 2, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 16, fontWeight: '600' }}>{item.count}</Text>
              </View>
              <View style={{ flex: 2, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 16, color: item.lastSeen > 5 ? '#e63946' : '#666' }}>{item.lastSeen} ngày</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderChat = () => (
    <View style={{ flex: 1 }}>
      <View style={styles.screenHeader}>
        <MessageCircle size={24} color={COLORS.primary} />
        <Text style={styles.screenTitle}>BÀN LUẬN</Text>
      </View>
      <View style={styles.chatContainer}>
        <TouchableOpacity
          style={styles.contactBtn}
          onPress={() => Linking.openURL('https://tawk.to/chat/6a0b5e53671ebf1c3f56145f/1jou6guh0')}
        >
          <Headphones size={20} color={COLORS.white} />
          <Text style={styles.contactBtnText}>Liên hệ Chăm sóc khách hàng</Text>
        </TouchableOpacity>
        <View style={styles.emptyChat}>
          <MessageCircle size={48} color="#ccc" />
          <Text style={styles.emptyChatText}>Vui lòng liên hệ CSKH để tham gia thảo luận</Text>
        </View>
      </View>
    </View>
  );

  const renderSoGhi = () => {
    const typeOptions = [
      'Dự đoán Miền Bắc',
      'Mã nạp tiền khớp với đề Miền Bắc',
      'Vòng quay may mắn'
    ];

    // Determine minigame type based on selected type_bet string
    let currentMinigameType: 'DU_DOAN' | 'MA_NAP' | 'VONG_QUAY' = 'DU_DOAN';
    if (betData.type_bet === 'Mã nạp tiền khớp với đề Miền Bắc') {
      currentMinigameType = 'MA_NAP';
    } else if (betData.type_bet === 'Vòng quay may mắn') {
      currentMinigameType = 'VONG_QUAY';
    }

    return (
      <View style={{ flex: 1, backgroundColor: '#fcfcfc' }}>
        <View style={styles.screenHeader}>
          <Edit3 size={24} color={COLORS.primary} />
          <Text style={styles.screenTitle}>MINIGAME TRÚNG THƯỞNG</Text>
        </View>

        <ScrollView style={{ flex: 1, padding: 15 }} keyboardShouldPersistTaps="handled">
          <View style={styles.minigameCard}>

            {/* Common Nick Telegram input for all minigames */}
            <Text style={styles.label}>Nick Telegram</Text>
            <TextInput
              style={styles.input}
              placeholder="@username"
              value={
                currentMinigameType === 'MA_NAP'
                  ? maNapData.telegram
                  : betData.telegram
              }
              onChangeText={(val) => {
                setBetData({ ...betData, telegram: val });
                setMaNapData({ ...maNapData, telegram: val });
              }}
            />

            {/* Dynamic Dropdown for Loại hình */}
            <Text style={styles.label}>Loại hình</Text>
            <TouchableOpacity
              style={[styles.input, { justifyContent: 'space-between', flexDirection: 'row', alignItems: 'center' }]}
              onPress={() => setShowTypeDropdown(!showTypeDropdown)}
            >
              <Text style={{ fontSize: 13, color: '#333', fontWeight: 'bold' }}>{betData.type_bet || 'Chọn Loại hình'}</Text>
              <Text style={{ fontSize: 12, color: '#666' }}>▼</Text>
            </TouchableOpacity>

            {showTypeDropdown && (
              <View style={styles.dropdownContainer}>
                {typeOptions.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setBetData({ ...betData, type_bet: opt });
                      setShowTypeDropdown(false);
                    }}
                  >
                    <Text style={styles.dropdownItemText}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* DYNAMIC FORM LAYOUT BASED ON DROPDOWN SELECTION */}

            {currentMinigameType === 'DU_DOAN' && (
              <View style={{ marginTop: 15 }}>
                <Text style={{ fontSize: 14, fontWeight: 'bold', color: COLORS.primary, marginBottom: 10, textAlign: 'center' }}>
                  🔥 DỰ ĐOÁN MIỀN BẮC
                </Text>

                <Text style={styles.label}>Số dự đoán</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Nhập số (VD: 88)"
                  keyboardType="numeric"
                  value={betData.number}
                  onChangeText={(val) => setBetData({ ...betData, number: val })}
                />

                <TouchableOpacity style={styles.btnPrimary} onPress={handleBetSubmit} disabled={loading}>
                  {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>GỬI SỐ DỰ ĐOÁN</Text>}
                </TouchableOpacity>
              </View>
            )}

            {currentMinigameType === 'MA_NAP' && (
              <View style={{ marginTop: 15 }}>
                <Text style={{ fontSize: 14, fontWeight: 'bold', color: COLORS.primary, marginBottom: 10, textAlign: 'center' }}>
                  💸 MÃ NẠP TIỀN KHỚP ĐỀ MB
                </Text>

                <Text style={styles.label}>Mã nạp tiền / Mã giao dịch</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Nhập mã nạp tiền (VD: MB8892)"
                  autoCapitalize="characters"
                  value={maNapData.code}
                  onChangeText={(val) => setMaNapData({ ...maNapData, code: val })}
                />
                <TouchableOpacity style={styles.btnPrimary} onPress={handleMaNapSubmit} disabled={loading}>
                  {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>GỬI DỰ ĐOÁN</Text>}
                </TouchableOpacity>
              </View>
            )}

            {currentMinigameType === 'VONG_QUAY' && (
              <View style={{ marginTop: 15 }}>
                <Text style={{ fontSize: 14, fontWeight: 'bold', color: COLORS.primary, marginBottom: 10, textAlign: 'center' }}>
                  🎡 VÒNG QUAY MAY MẮN
                </Text>

                <Text style={styles.label}>Số dự đoán</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Nhập số dự đoán của bạn"
                  keyboardType="numeric"
                  value={betData.number}
                  onChangeText={(val) => setBetData({ ...betData, number: val })}
                />

                <TouchableOpacity style={styles.btnPrimary} onPress={handleBetSubmit} disabled={loading}>
                  {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>GỬI SỐ DỰ ĐOÁN</Text>}
                </TouchableOpacity>
              </View>
            )}

          </View>
          <Text style={{ marginTop: 15, textAlign: 'center', color: '#e63946', fontSize: 13, fontStyle: 'italic', paddingHorizontal: 10 }}>
            *Lưu ý: Inbox admin qua <Text style={{ textDecorationLine: 'underline', fontWeight: 'bold' }} onPress={() => Linking.openURL('https://tawk.to/chat/6a0b5e53671ebf1c3f56145f/1jou6guh0')}>livechat</Text> để kiểm tra kết quả.
          </Text>
        </ScrollView>
      </View>
    );
  };

  const renderAccount = () => (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <View style={styles.screenHeader}>
        <User size={24} color={COLORS.primary} />
        <Text style={styles.screenTitle}>TÀI KHOẢN</Text>
      </View>
      <View style={styles.formCard}>
        <Text style={styles.label}>Tên đăng nhập</Text>
        <TextInput style={styles.input} placeholder="Nhập username" value={userData.username} onChangeText={(val) => setUserData({ ...userData, username: val })} />
        <Text style={styles.label}>Số điện thoại</Text>
        <TextInput style={styles.input} placeholder="Nhập số điện thoại" keyboardType="phone-pad" value={userData.phone} onChangeText={(val) => setUserData({ ...userData, phone: val })} />
        <Text style={styles.label}>Email</Text>
        <TextInput style={styles.input} placeholder="example@gmail.com" keyboardType="email-address" value={userData.email} onChangeText={(val) => setUserData({ ...userData, email: val })} />
        <TouchableOpacity style={styles.btnPrimary} onPress={handleRegister} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>ĐĂNG KÝ</Text>}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'RESULTS': return renderLotteryResults();
      case 'DB_NAM': return renderDBNam();
      case 'G1_NAM': return renderG1Nam();
      case 'LO': return renderLo();
      case 'CHAT': return renderChat();
      case 'SO_GHI': return renderSoGhi();
      case 'ACCOUNT': return renderAccount();
      default: return renderLotteryResults();
    }
  };

  const renderFooter = () => (
    <View style={styles.footer}>
      {[
        { id: 'RESULTS', label: 'KẾT QUẢ', icon: Home },
        { id: 'DB_NAM', label: 'ĐB NĂM', icon: TrendingUp },
        { id: 'G1_NAM', label: 'NHẤT NĂM', icon: Award },
        { id: 'LO', label: 'LÔ', icon: BarChart2 },
        { id: 'CHAT', label: 'BÀN LUẬN', icon: MessageCircle },
        { id: 'SO_GHI', label: 'SỐ GHI', icon: Edit3 },
      ].map((tab) => (
        <TouchableOpacity key={tab.id} style={styles.tabItem} onPress={() => setActiveTab(tab.id as Tab)}>
          <tab.icon size={22} color={activeTab === tab.id ? COLORS.primary : '#888'} />
          <Text style={[styles.tabLabel, activeTab === tab.id && styles.activeTabLabel]}>{tab.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <View style={[styles.mainContainer, { paddingBottom: insets.bottom, backgroundColor: 'white' }]}>
      <StatusBar barStyle={activeTab === 'RESULTS' ? "light-content" : "dark-content"} backgroundColor={activeTab === 'RESULTS' ? COLORS.primary : 'white'} />
      {activeTab === 'RESULTS' && renderHeader()}
      <View style={[{ flex: 1, backgroundColor: 'white' }, activeTab !== 'RESULTS' && { paddingTop: insets.top }]}>{renderContent()}</View>
      {renderFooter()}
    </View>
  );
};

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: COLORS.background },
  header: {
    paddingTop: 10,
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: 20, borderBottomRightRadius: 20,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 5, elevation: 8, zIndex: 10,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.white, letterSpacing: 1 },
  regionContainer: { flexDirection: 'row', justifyContent: 'space-around', paddingBottom: 15 },
  regionButton: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)' },
  activeRegionButton: { backgroundColor: COLORS.white },
  regionText: { color: COLORS.white, fontWeight: 'bold', fontSize: 11 },
  activeRegionText: { color: COLORS.primary },
  footer: {
    flexDirection: 'row', height: 70, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: '#eee',
    justifyContent: 'space-around', alignItems: 'center', paddingBottom: Platform.OS === 'ios' ? 15 : 0,
  },
  tabItem: { alignItems: 'center', justifyContent: 'center', width: width / 6 },
  tabLabel: { fontSize: 9, color: '#888', marginTop: 4, fontWeight: 'bold' },
  activeTabLabel: { color: COLORS.primary },
  container: { flex: 1 },
  screenHeader: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: '#eee' },
  screenTitle: { fontSize: 16, fontWeight: 'bold', marginLeft: 10, color: COLORS.text },
  formCard: { backgroundColor: COLORS.white, borderRadius: 15, padding: 20, elevation: 3, marginTop: 15 },
  label: { fontSize: 13, fontWeight: 'bold', color: COLORS.text, marginBottom: 5, marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 10, fontSize: 15 },
  row: { flexDirection: 'row' },
  btnPrimary: { backgroundColor: COLORS.primary, borderRadius: 8, padding: 15, alignItems: 'center', marginTop: 20 },
  btnText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
  chatContainer: { flex: 1, padding: 15 },
  emptyChat: { flex: 1, justifyContent: 'center', alignItems: 'center', opacity: 0.6 },
  emptyChatText: { marginTop: 15, fontSize: 14, color: '#666', textAlign: 'center' },
  contactBtn: {
    flexDirection: 'row',
    backgroundColor: '#0088cc',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  contactBtnText: {
    color: COLORS.white,
    fontWeight: 'bold',
    marginLeft: 10,
    fontSize: 14,
  },
  loader: { position: 'absolute', top: '50%', left: '50%', marginLeft: -20, marginTop: -20 },
  resultsInfo: { flexDirection: 'row', alignItems: 'center', padding: 12, flex: 1 },
  resultsHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee', paddingRight: 15 },
  resultsInfoText: { marginLeft: 8, fontSize: 13, color: '#666', fontWeight: 'bold' },
  tableContainer: { margin: 10, backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#eee' },
  prizeRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#eee', minHeight: 45 },
  specialPrizeRow: { backgroundColor: '#fff5f5' },
  prizeLabelContainer: { width: 80, justifyContent: 'center', alignItems: 'center', borderRightWidth: 1, borderRightColor: '#eee', backgroundColor: '#fcfcfc' },
  prizeLabel: { fontSize: 12, fontWeight: 'bold', color: '#555' },
  specialPrizeLabel: { color: COLORS.primary },
  prizeValuesContainer: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', padding: 5 },
  prizeValue: { fontSize: 16, fontWeight: 'bold', color: '#333', marginHorizontal: 8, marginVertical: 4, letterSpacing: 1 },
  specialPrizeValue: { fontSize: 24, color: COLORS.primary, fontWeight: '900' },
  // Native Table Styles
  cell: { width: 50, height: 35, borderRightWidth: 1, borderBottomWidth: 1, borderColor: '#eee', justifyContent: 'center', alignItems: 'center' },
  headerCell: { backgroundColor: '#f1f1f1', height: 40 },
  headerCellText: { fontSize: 11, fontWeight: 'bold', color: '#666' },
  tableHeaderRow: { flexDirection: 'row', backgroundColor: '#f1f1f1' },
  tableRow: { flexDirection: 'row' },
  cellText: { fontSize: 13, fontWeight: '500' },
  cellTextSmall: { fontSize: 11, textAlign: 'center' },
  yearPickerContainer: { flexDirection: 'row', alignItems: 'center', padding: 10, backgroundColor: '#fcfcfc', borderBottomWidth: 1, borderBottomColor: '#eee' },
  yearPickerLabel: { fontSize: 12, fontWeight: 'bold', color: '#666', marginRight: 10 },
  yearItem: { paddingVertical: 5, paddingHorizontal: 12, borderRadius: 15, marginRight: 8, backgroundColor: '#eee' },
  activeYearItem: { backgroundColor: COLORS.primary },
  yearItemText: { fontSize: 12, color: '#333' },
  activeYearItemText: { color: '#fff', fontWeight: 'bold' },
  provinceTabsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  provinceTabButton: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#f1f3f5',
    marginHorizontal: 5,
    borderWidth: 1,
    borderColor: '#e9ecef'
  },
  activeProvinceTabButton: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary
  },
  provinceTabButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#495057'
  },
  activeProvinceTabButtonText: {
    color: '#fff'
  },
  minigameTabContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#fff',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  minigameTabButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#f0f0f0'
  },
  activeMinigameTabButton: {
    backgroundColor: COLORS.primary
  },
  minigameTabButtonText: {
    fontSize: 12,
    color: '#666',
    fontWeight: 'bold'
  },
  activeMinigameTabButtonText: {
    color: '#fff'
  },
  minigameCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    elevation: 3,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4
  },
  minigameHeaderTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center'
  },
  dropdownContainer: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginTop: 5,
    overflow: 'hidden'
  },
  dropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  dropdownItemText: {
    fontSize: 15,
    color: '#333'
  },
  rulesCard: {
    backgroundColor: '#fffbeb',
    borderColor: '#feebc8',
    borderWidth: 1,
    borderRadius: 10,
    padding: 15,
    marginTop: 20
  },
  rulesTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#c05621',
    marginBottom: 5
  },
  rulesText: {
    fontSize: 12,
    color: '#7b341e',
    lineHeight: 18
  },
  wheelContainer: {
    width: 240,
    height: 240,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 20,
    position: 'relative'
  },
  wheelNeedle: {
    position: 'absolute',
    top: -10,
    zIndex: 10,
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 12,
    borderRightWidth: 12,
    borderBottomWidth: 24,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#e63946',
    transform: [{ rotate: '180deg' }]
  },
  wheelBody: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 5,
    borderColor: '#333',
    backgroundColor: '#fff',
    overflow: 'hidden',
    position: 'relative'
  },
  wheelSegment: {
    position: 'absolute',
    width: 210,
    height: 210,
    alignItems: 'center',
    justifyContent: 'flex-start'
  },
  segmentDivider: {
    position: 'absolute',
    width: 2,
    height: 105,
    backgroundColor: '#333',
    left: '50%',
    top: '50%',
    transform: [{ translateY: -105 }]
  },
  wheelSegmentText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 25,
    transform: [{ rotate: '0deg' }]
  },
  wheelCenterButton: {
    position: 'absolute',
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e63946',
    borderWidth: 3,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5
  },
  wheelCenterButtonText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold'
  },
});

const AppWrapper = () => (
  <SafeAreaProvider>
    <App />
  </SafeAreaProvider>
);

export default AppWrapper;
